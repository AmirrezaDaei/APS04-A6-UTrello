#include "system.hpp"

System::System(const string& address) : logged_in_user(nullptr), parser(router) {
    fstream file(address);
    string line;
    getline(file, line);
    while(getline(file, line)) {
        if(line.empty())
            continue;
        istringstream iss(line);
        string day, month, year;
        getline(iss, day, CSV_DELIMITER);
        getline(iss, month, CSV_DELIMITER);
        getline(iss, year);
        if(!year.empty() && year.back() == '\r')
            year.pop_back();
        holidays.push_back(Date(stoi(year), stoi(month), stoi(day)));
    }
}

void System::run() {
    string commandLine;
    while(getline(cin, commandLine)) {
        try {
            handleRequestCmd(commandLine);
        }
        catch(runtime_error& ex) {
            cout << ex.what() << endl;
        }
        catch(...) {
            cout << BAD_REQUEST_ERROR << endl;
        }
    }
}

bool System::doesUserExists(const string& username) const {
    for(const auto& user : users)
        if(user->getName() == username)
            return true;
    return false;
}

bool System::isAnyUserLoggedIn() const {
    return logged_in_user != nullptr;
}

bool System::isHoliday(const Date& date) const {
    for(const auto& holiday : holidays)
        if(date == holiday)
            return true;
    return false;
}

shared_ptr<User> System::findUser(const string& username, const string& password) {
    for(const auto& user : users) {
        if(user->getName() == username) {
            if(user->isPasswordOk(password))
                return user;
            throw InvalidPassword(PERMISSION_DENIED_ERROR);
        }
    }
    throw UsernameNotFound(NOT_FOUND_ERROR);
}

shared_ptr<User> System::findUser(const string& username) {
    for(const auto& user : users) {
        if(user->getName() == username)
            return user;
    }
    throw UsernameNotFound(NOT_FOUND_ERROR);
}

void System::checkAccess(CommandType type) const {
    if(type == CommandType::SIGNUP || type == CommandType::LOGIN) {
        if(isAnyUserLoggedIn())
            throw UserAlreadyLoggedIn(PERMISSION_DENIED_ERROR);
        return;
    }
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
}

void System::handleRequestCmd(const string& commandLine) {
    Command command = parser.parse(commandLine);
    checkAccess(command.getType());
    router.schema(command.getType()).validate(command.getArguments());
    execute(command);
}

void System::execute(const Command& command) {
    switch(command.getType()) {
    case CommandType::SIGNUP:
        signup(command);
        break;
    case CommandType::LOGIN:
        login(command);
        break;
    case CommandType::LOGOUT:
        logout();
        break;
    case CommandType::ADD_TASK:
        addTask(command);
        break;
    case CommandType::EDIT_TASK:
        editTask(command);
        break;
    case CommandType::DELETE_TASK:
        deleteTask(command);
        break;
    case CommandType::ADD_EVENT:
        addNormalEvent(command);
        break;
    case CommandType::ADD_PERIODIC_EVENT:
        addPeriodicEvent(command);
        break;
    case CommandType::REPORT:
        report(command);
        break;
    case CommandType::ADD_JOIN_EVENT:
        addJoinEvent(command);
        break;
    case CommandType::REPORT_INVITATIONS:
        reportInvitations();
        break;
    case CommandType::CONFIRM_JOIN_EVENT:
        confirmJoinEvent(command);
        break;
    case CommandType::REJECT_JOIN_EVENT:
        rejectJoinEvent(command);
        break;
    default:
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
    }
}

void System::signup(const Command& command) {
    string username = command.quoted(Key::USERNAME);
    string password = command.quoted(Key::PASSWORD);
    if(doesUserExists(username))
        throw UserAlreadyExists(BAD_REQUEST_ERROR);
    logged_in_user = make_shared<User>(username, password);
    users.push_back(logged_in_user);
    cout << OK << endl;
}

void System::login(const Command& command) {
    string username = command.quoted(Key::USERNAME);
    string password = command.quoted(Key::PASSWORD);
    logged_in_user = findUser(username, password);
    logged_in_user->assignConfirmedEvents();
    cout << OK << endl;
}

void System::logout() {
    logged_in_user = nullptr;
    cout << OK << endl;
}

void System::addTask(const Command& command) {
    Date date(command.raw(Key::DATE));
    Time time(command.integer(Key::TIME));
    string title = command.quoted(Key::TITLE);
    string description = command.has(Key::DESCRIPTION) ? command.quoted(Key::DESCRIPTION) : "";

    shared_ptr<Activity> activity = make_shared<Task>(title, date, time, logged_in_user->getTaskId(), description);
    logged_in_user->addActivity(activity);
    cout << OK << endl;
}

void System::deleteTask(const Command& command) {
    unsigned int task_id = command.integer(Key::TASK_ID);
    logged_in_user->deleteTask(task_id);
}

void System::editTask(const Command& command) {
    unsigned int task_id = command.integer(Key::TASK_ID);
    bool has_date = command.has(Key::DATE);
    bool has_time = command.has(Key::TIME);
    bool has_title = command.has(Key::TITLE);
    bool has_description = command.has(Key::DESCRIPTION);

    if(!has_date && !has_time && !has_title && !has_description)
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);

    Date date;
    if(has_date)
        date = Date(command.raw(Key::DATE));
    Time time(0);
    if(has_time)
        time = Time(command.integer(Key::TIME));
    string title;
    if(has_title)
        title = command.quoted(Key::TITLE);
    string description;
    if(has_description)
        description = command.quoted(Key::DESCRIPTION);

    shared_ptr<Activity> task = logged_in_user->findTask(task_id);
    if(has_date)
        task->setDate(date);
    if(has_time)
        task->setTime(time);
    if(has_title)
        task->setTitle(title);
    if(has_description)
        task->setDescription(description);
    cout << OK << endl;
}

void System::addNormalEvent(const Command& command) {
    Date date(command.raw(Key::DATE));
    Time start_time(command.integer(Key::START_TIME));
    unsigned int duration = command.integer(Key::DURATION);
    Time end_time = start_time + duration;
    string title = command.quoted(Key::TITLE);
    string description = command.has(Key::DESCRIPTION) ? command.quoted(Key::DESCRIPTION) : "";

    if(logged_in_user->hasOverlap(date, start_time, end_time))
        throw OverlapFound(OVERLAP_ERROR);
    if(isHoliday(date))
        throw HolidayFound(HOLIDAY_ERROR);

    shared_ptr<Activity> event = make_shared<NormalEvent>(
        title, date, start_time, duration, logged_in_user->getNormalEventId(), description);
    logged_in_user->addActivity(event);
    cout << OK << endl;
}

vector<Weekday> System::parseWeekdays(const string& weekdays_str) const {
    vector<Weekday> weekdays;
    if(weekdays_str.empty())
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);

    size_t start = 0;
    while(true) {
        size_t comma = weekdays_str.find(WEEKDAYS_DELIMITER, start);
        string token = weekdays_str.substr(start, comma == string::npos ? string::npos : comma - start);
        if(token.empty())
            throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
        weekdays.push_back(strToWeekday(token));
        if(comma == string::npos)
            break;
        start = comma + 1;
    }
    return weekdays;
}

void System::addPeriodicEvent(const Command& command) {
    string type_name = command.raw(Key::TYPE);
    PeriodType type;
    if(type_name == PeriodTypeName::DAILY)
        type = PeriodType::DAILY;
    else if(type_name == PeriodTypeName::WEEKLY)
        type = PeriodType::WEEKLY;
    else if(type_name == PeriodTypeName::MONTHLY)
        type = PeriodType::MONTHLY;
    else
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);

    Date start_date(command.raw(Key::START_DATE));
    Date end_date(command.raw(Key::END_DATE));
    if(end_date < start_date)
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);

    Time start_time(command.integer(Key::START_TIME));
    unsigned int duration = command.integer(Key::DURATION);
    Time end_time = start_time + duration;
    string title = command.quoted(Key::TITLE);
    string description = command.has(Key::DESCRIPTION) ? command.quoted(Key::DESCRIPTION) : "";

    vector<Weekday> weekdays;
    unsigned int day = 0;
    if(type == PeriodType::WEEKLY)
        weekdays = parseWeekdays(command.raw(Key::WEEKDAYS));
    else if(type == PeriodType::MONTHLY)
        day = command.integer(Key::DAY);

    vector<Date> candidate_dates;
    Date current_date = start_date;
    while(current_date <= end_date) {
        bool matches = false;
        if(type == PeriodType::DAILY)
            matches = true;
        else if(type == PeriodType::WEEKLY) {
            for(Weekday weekday : weekdays) {
                if(current_date.getWeekday() == weekday) {
                    matches = true;
                    break;
                }
            }
        }
        else if(type == PeriodType::MONTHLY)
            matches = current_date.getDay() == day;

        if(matches)
            candidate_dates.push_back(current_date);
        current_date.advanceByOneDay();
    }

    for(const auto& date : candidate_dates) {
        if(logged_in_user->hasOverlap(date, start_time, end_time))
            throw OverlapFound(OVERLAP_ERROR);
    }

    vector<Date> dates;
    bool holiday_found = false;
    for(const auto& date : candidate_dates) {
        if(isHoliday(date))
            holiday_found = true;
        else
            dates.push_back(date);
    }

    shared_ptr<Activity> event = make_shared<PeriodicEvent>(
        title, start_date, dates, start_time, duration, type,
        logged_in_user->getPeriodicEventId(), description);
    logged_in_user->addActivity(event);

    if(holiday_found)
        throw HolidayFound(HOLIDAY_ERROR);
    cout << OK << endl;
}

void System::report(const Command& command) {
    Date to(command.raw(Key::TO));
    Date from;
    if(command.has(Key::FROM))
        from = Date(command.raw(Key::FROM));

    bool has_type = command.has(Key::TYPE);
    ActType type = ActType::TASK;
    if(has_type)
        type = strToActType(command.raw(Key::TYPE));

    vector<ActivityDatePair> activities;
    if(has_type)
        activities = logged_in_user->gatherActivities(from, to, type);
    else
        activities = logged_in_user->gatherAllActivities(from, to);

    if(activities.empty())
        throw ThereIsNoActivityToReport(EMPTY_ERROR);
    logged_in_user->report(activities);
}

vector<string> System::parseGuests(const string& guests_str) const {
    vector<string> guests;
    if(guests_str.empty())
        return guests;

    size_t start = 0;
    while(true) {
        size_t comma = guests_str.find(GUESTS_DELIMITER, start);
        guests.push_back(guests_str.substr(start, comma == string::npos ? string::npos : comma - start));
        if(comma == string::npos)
            break;
        start = comma + 1;
    }
    return guests;
}

void System::addJoinEvent(const Command& command) {
    string guests_str = command.quoted(Key::GUESTS);
    Date date(command.raw(Key::DATE));
    Time start_time(command.integer(Key::START_TIME));
    Time end_time(command.integer(Key::END_TIME));
    if(start_time.hour >= end_time.hour)
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);

    string title = command.quoted(Key::TITLE);
    string description = command.has(Key::DESCRIPTION) ? command.quoted(Key::DESCRIPTION) : "";

    vector<string> guest_names = parseGuests(guests_str);
    vector<shared_ptr<User>> guests;
    for(const auto& username : guest_names)
        guests.push_back(findUser(username));
    if(guests.empty())
        throw ThereIsNoGuestToCreateJoinEvent(BAD_REQUEST_ERROR);

    if(logged_in_user->hasOverlap(date, start_time, end_time))
        throw OverlapFound(OVERLAP_ERROR);
    if(isHoliday(date))
        throw HolidayFound(HOLIDAY_ERROR);

    shared_ptr<Activity> join_event = make_shared<JoinEvent>(
        title, date, start_time, end_time, logged_in_user->getName(), description);
    logged_in_user->addHostedPending(join_event);
    for(const auto& guest : guests) {
        guest->addPending(join_event);
        guest->sendJoinRequest(JoinRequest(join_event->getId(), title, date, start_time, end_time));
    }
    cout << OK << endl;
}

void System::reportInvitations() {
    if(logged_in_user->getRequests().empty())
        throw ThereIsNoInvitation(EMPTY_ERROR);
    for(const auto& request : logged_in_user->getRequests()) {
        cout << request.event_id << ": \"" << request.title << "\" - "
             << request.date.formattedDate() << " - " << request.start_time.hour
             << " - " << request.end_time.hour << endl;
    }
}

void System::confirmJoinEvent(const Command& command) {
    unsigned int id = command.integer(Key::INVITATION_ID);
    logged_in_user->confirmJoinEvent(id);
    cout << OK << endl;
}

void System::rejectJoinEvent(const Command& command) {
    unsigned int id = command.integer(Key::INVITATION_ID);
    logged_in_user->rejectJoinEvent(id);
    cout << OK << endl;
}
