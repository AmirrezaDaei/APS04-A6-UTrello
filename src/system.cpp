#include "system.hpp"

System::System(const string& addr) : logged_in_user(nullptr) {
    fstream file(addr);
    string line;
    getline(file, line);
    while(getline(file, line)) {
        istringstream iss(line);
        string day, month, year;
        getline(iss, day, CSV_DELIMITER);
        getline(iss, month, CSV_DELIMITER);
        getline(iss, year);
        holidays.push_back(Date(stoi(year), stoi(month), stoi(day)));
    }
}

void System::run() {
    string commandLine;
    while(getline(cin, commandLine)) {
        try {
            handleRequestCmd(commandLine);
        }
        catch (InvalidHTTPRequest& ex) {
            cin.clear();
            cout << ex.what() << endl;
        }
        catch (runtime_error& ex) {
            cout << ex.what() << endl;
        }
        catch (invalid_argument& ex) {
            cout << BAD_REQUEST_ERROR << endl;
        }
        catch (...) {
            cout << BAD_REQUEST_ERROR << endl;
        }
    }
}

bool System::doesUserExists(string username) {
    for(shared_ptr<User> user : users)
        if(user->getName() == username)
            return true;
    return false;
}

bool System::isAnyUserLoggedIn() {
    if(logged_in_user != nullptr) 
        return true;
    return false;
}

shared_ptr<User> System::findUser(string username, string password) {
    for(shared_ptr<User> user : users) {
        if(user->getName() == username) {
            if(user->isPasswordOk(password))
                return user;
            else
                throw InvalidPassword(PERMISSION_DENIED_ERROR);
        }
    }
    throw UsernameNotFound(NOT_FOUND_ERROR);
}

void System::handlePostCmd(istringstream& iss) {
    string path, q_mark;
    getline(iss, path, COMMAND_DELIMITER);
    getline(iss, q_mark, COMMAND_DELIMITER);
    if(q_mark != QUERY_STRING_DELIMITER)
        throw InvalidQueryStringDelimiter(BAD_REQUEST_ERROR);
    else if(path == Path::SIGNUP)
        signup(iss);
    else if(path == Path::LOGOUT)
        logout();
    else if(path == Path::LOGIN)
        login(iss);
    else if(path == Path::TASK)
        addTask(iss);
    else if(path == Path::EVENT)
        addNormalEvent(iss);
    else if(path == Path::PERIODIC_EVENT)
        addPeriodicEvent(iss);
    else if(path == Path::REPORT)
        report(iss);
    else if(path == Path::JOIN_EVENT)
        addJoinEvent(iss);
    else if(path == Path::CONFIRM_JOIN_EVENT)
        confirmJoinEvent(iss);
    else if(path == Path::REJECT_JOIN_EVENT)
        rejectJoinEvent(iss);
    else
        throw EndpointNotFound(NOT_FOUND_ERROR);
}

vector<string> System::handleSigningArguments(istringstream&  iss) {
    vector<string> values(SIGNING_ARGUMENTS_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::USERNAME) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            values[0] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::PASSWORD) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            values[1] = value;
            argument_count++;
            required_keys_count++;
        }
        argument_count++;
    }
    if(required_keys_count < SIGNING_ARGUMENTS_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return values;
}

void System::signup(istringstream& iss) {
    vector<string> values = handleSigningArguments(iss);
    string username = values[0], password = values[1];
    if(isAnyUserLoggedIn())
        throw UserAlreadyLoggedIn(PERMISSION_DENIED_ERROR);
    if(doesUserExists(username))
        throw UserAlreadyExists(BAD_REQUEST_ERROR);
    try {
        logged_in_user = make_shared<User>(username, password);
        users.push_back(logged_in_user);
        cout << OK << endl;
    }
    catch(exception& ex) {
        cout << ex.what() << endl;
    }
}

void System::logout() {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    logged_in_user = nullptr;
    cout << OK << endl;
}

void System::login(istringstream& iss) {
    vector<string> values = handleSigningArguments(iss);
    string username = values[0], password = values[1];
    if(isAnyUserLoggedIn())
        throw UserAlreadyLoggedIn(PERMISSION_DENIED_ERROR);
    logged_in_user = findUser(username, password);
    logged_in_user->assignConfirmedEvents();
    cout << OK << endl;
}

vector<string> System::handleAddTaskArguments(istringstream& iss) {
    vector<string> values(ADD_TASK_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[0] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::TIME) {
            getline(iss, value, COMMAND_DELIMITER);
            values[1] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::TITLE) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            values[2] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DESCRIPTION) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            if(!value.empty()) {
                values[3] = value;
            }
            argument_count++;
        }
        argument_count++;
    }
    if(required_keys_count < ADD_TASK_REQUIRED_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return values;
}

void System::addTask(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    vector<string> values = handleAddTaskArguments(iss);
    string title = values[2], description = values[3];
    Date start_date(values[0]);
    Time time(stoi(values[1]));
    shared_ptr<Activity> activity = make_shared<Task>(title, start_date, time, logged_in_user->getTaskId(), description);
    logged_in_user->addActivity(activity);
    cout << OK << endl;
}

void System::handleDeleteCmd(istringstream& iss) {
    string path, q_mark;
    getline(iss, path, COMMAND_DELIMITER);
    getline(iss, q_mark, COMMAND_DELIMITER);
    if(q_mark != QUERY_STRING_DELIMITER)
        throw InvalidQueryStringDelimiter(BAD_REQUEST_ERROR);
    else if(path == Path::TASK)
        deleteTask(iss);
    else
        throw EndpointNotFound(NOT_FOUND_ERROR);
}

unsigned int System::handleDeleteTaskArguments(istringstream& iss) {
    string current_argument, value, task_id;
    unsigned int argument_count = 0;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::TASK_ID) {
            getline(iss, value, COMMAND_DELIMITER);
            task_id = value;
            argument_count++;
        }
        argument_count++;
    }
    if(task_id.empty())
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return stoi(task_id);
}

void System::deleteTask(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    unsigned task_id = handleDeleteTaskArguments(iss);
    logged_in_user->deleteTask(task_id);
}

string System::handlePeriodicEventType(istringstream& iss) {
    string current_argument, value;
    streampos original_pos = iss.tellg();
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::TYPE) {
            getline(iss, value, COMMAND_DELIMITER);
            iss.clear();
            iss.seekg(original_pos);
            return value;
        }
    }
    throw invalid_argument(BAD_REQUEST_ERROR);
}

vector<string> System::handleAddNormalEventArguments(istringstream& iss) {
    vector<string> values(ADD_NORMAL_EVENT_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[0] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::START_TIME) {
            getline(iss, value, COMMAND_DELIMITER);
            values[1] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DURATION) {
            getline(iss, value, COMMAND_DELIMITER);
            values[2] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::TITLE) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            values[3] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DESCRIPTION) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            if(!value.empty()) {
                values[4] = value;
            }
            argument_count++;
        }
        argument_count++;
    }
    if(required_keys_count < ADD_NORMAL_EVENT_REQUIRED_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return values;
}

void System::addNormalEvent(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    vector<string> values = handleAddNormalEventArguments(iss);
    string title = values[3], description = values[4];
    unsigned int duration = stoi(values[2]);
    Date start_date(values[0]);
    Time start_time(stoi(values[1])), end_time(Time(stoi(values[1])) + duration);
    for(auto holiday : holidays) {
        if(start_date == holiday)
            throw HolidayFound(HOLIDAY_ERROR);
    }
    if(logged_in_user->hasOverlap(start_date, start_time, end_time))
        throw OverlapFound(OVERLAP_ERROR);
    logged_in_user->addDate(start_date);
    shared_ptr<Activity> normal_event = make_shared<NormalEvent>(title, start_date, start_time, duration, logged_in_user->getNormalEventId(), description);
    logged_in_user->addActivity(normal_event);
    cout << OK << endl;
}

vector<string> System::handleAddDailyEventArguments(istringstream& iss) {
    vector<string> values(ADD_DAILY_EVENT_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::START_DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[0] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::END_DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[1] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::START_TIME) {
            getline(iss, value, COMMAND_DELIMITER);
            values[2] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DURATION) {
            getline(iss, value, COMMAND_DELIMITER);
            values[3] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::TITLE) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            values[4] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DESCRIPTION) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            if(!value.empty()) {
                values[5] = value;
            }
            argument_count++;
        }
        argument_count++;
    }
    if(required_keys_count < ADD_NORMAL_EVENT_REQUIRED_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return values;
}

void System::addDailyEvent(istringstream& iss) {
    vector<string> values = handleAddDailyEventArguments(iss);
    string title = values[4], description = values[5];
    unsigned int duration = stoi(values[3]);
    Date start_date(values[0]), current_date(values[0]), end_date(values[1]), decoy_end_date(values[1]);
    Time start_time(stoi(values[2])), end_time(Time(stoi(values[2])) + duration);
    vector<Date> dates;
    bool holiday_found = false;
    while(current_date <= decoy_end_date) {
        if(logged_in_user->hasOverlap(current_date, start_time, end_time))
            throw OverlapFound(OVERLAP_ERROR);
        current_date.advanceByOneDay();
    }
    current_date = Date(values[0]);
    while(current_date <= decoy_end_date) {
        if(doesEventContactsHoliday(current_date, dates))
            holiday_found = true;
        current_date.advanceByOneDay();
    }
    shared_ptr<Activity> periodic_event = make_shared<PeriodicEvent>(title, start_date, dates, start_time, duration, PeriodType::DAILY, logged_in_user->getPeriodicEventId(), description);
    logged_in_user->addActivity(periodic_event);
    if(holiday_found)
        throw HolidayFound(HOLIDAY_ERROR);
    cout << OK << endl;
}

vector<string> System::handleAddWeeklyEventArguments(istringstream& iss) {
    vector<string> values(ADD_WEEKLY_EVENT_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::START_DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[0] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::END_DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[1] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::START_TIME) {
            getline(iss, value, COMMAND_DELIMITER);
            values[2] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DURATION) {
            getline(iss, value, COMMAND_DELIMITER);
            values[3] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::WEEKDAYS) {
            getline(iss, value, COMMAND_DELIMITER);
            values[4] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::TITLE) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            values[5] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DESCRIPTION) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            if(!value.empty()) {
                values[6] = value;
            }
            argument_count++;
        }
        argument_count++;
    }
    if(required_keys_count < ADD_WEEKLY_EVENT_REQUIRED_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return values;
}

vector<Weekday> System::parseWeekdays(string weekdays_str) {
    vector<Weekday> weekdays;
    string token;
    istringstream iss(weekdays_str);
    while(getline(iss, token, WEEKDAYS_DELIMITER))
        weekdays.push_back(strToWeekday(token));
    return weekdays;
}

void System::addWeeklyEvent(istringstream& iss) {
    vector<string> values = handleAddWeeklyEventArguments(iss);
    string title = values[5], description = values[6];
    unsigned int duration = stoi(values[3]);
    Date start_date(values[0]), current_date(values[0]), end_date(values[1]), decoy_end_date(values[1]);
    Time start_time(stoi(values[2])), end_time(Time(stoi(values[2])) + duration);
    vector<Weekday> weekdays = parseWeekdays(values[4]);
    if(weekdays.size() == 0)
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    vector<Date> dates;
    bool holiday_found = false;
    while(current_date <= decoy_end_date) {
        for(Weekday weekday : weekdays) {
            if(current_date.getWeekday() == weekday) {
                if(logged_in_user->hasOverlap(current_date, start_time, end_time))
                    throw OverlapFound(OVERLAP_ERROR);
            }
        }
        current_date.advanceByOneDay();
    }
    current_date = Date(values[0]);
    while(current_date <= decoy_end_date) {
        for(Weekday weekday : weekdays) {
            if(current_date.getWeekday() == weekday) {
                if(doesEventContactsHoliday(current_date, dates))
                    holiday_found = true;
                break;
            }
        }
        current_date.advanceByOneDay();
    }
    shared_ptr<Activity> periodic_event = make_shared<PeriodicEvent>(title, start_date, dates, start_time, duration, PeriodType::WEEKLY, logged_in_user->getPeriodicEventId(), description);
    logged_in_user->addActivity(periodic_event);
    if(holiday_found)
        throw HolidayFound(HOLIDAY_ERROR);
    cout << OK << endl;
}

vector<string> System::handleAddMonthlyEventArguments(istringstream& iss) {
    vector<string> values(ADD_MONTHLY_EVENT_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::START_DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[0] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::END_DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[1] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::START_TIME) {
            getline(iss, value, COMMAND_DELIMITER);
            values[2] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DURATION) {
            getline(iss, value, COMMAND_DELIMITER);
            values[3] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DAY) {
            getline(iss, value, COMMAND_DELIMITER);
            values[4] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::TITLE) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            values[5] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DESCRIPTION) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            if(!value.empty()) {
                values[6] = value;
            }
            argument_count++;
        }
        argument_count++;
    }
    if(required_keys_count < ADD_MONTHLY_EVENT_REQUIRED_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return values;
}

void System::addMonthlyEvent(istringstream& iss) {
    vector<string> values = handleAddMonthlyEventArguments(iss);
    string title = values[5], description = values[6];
    unsigned int duration = stoi(values[3]), day = stoi(values[4]);
    Date start_date(values[0]), current_date(values[0]), end_date(values[1]), decoy_end_date(values[1]);
    Time start_time(stoi(values[2])), end_time(Time(stoi(values[2])) + duration);
    vector<Date> dates;
    bool holiday_found = false;
    while(current_date <= decoy_end_date) {
        if(current_date.getDay() == day) {
            if(logged_in_user->hasOverlap(current_date, start_time, end_time))
                throw OverlapFound(OVERLAP_ERROR);
        }
        current_date.advanceByOneDay();
    }
    current_date = Date(values[0]);
    while(current_date <= decoy_end_date) {
        if(current_date.getDay() == day) {
            if(doesEventContactsHoliday(current_date, dates))
                holiday_found = true;
        }
        current_date.advanceByOneDay();
    }
    shared_ptr<Activity> periodic_event = make_shared<PeriodicEvent>(title, start_date, dates, start_time, duration, PeriodType::MONTHLY, logged_in_user->getPeriodicEventId(), description);
    logged_in_user->addActivity(periodic_event);
    if(holiday_found)
        throw HolidayFound(HOLIDAY_ERROR);
    cout << OK << endl;
}

void System::addPeriodicEvent(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    string type = handlePeriodicEventType(iss);
    if(type == PeriodTypeName::DAILY)
        addDailyEvent(iss);
    else if(type == PeriodTypeName::WEEKLY)
        addWeeklyEvent(iss);
    else if(type == PeriodTypeName::MONTHLY)
        addMonthlyEvent(iss);
}

bool System::doesEventContactsHoliday(Date& date, vector<Date>& dates) {
    for(auto holiday : holidays) {
        if(date == holiday) 
            return true;
    }
    dates.push_back(date);
    logged_in_user->addDate(date);
    return false;
}

vector<string> System::handleReportArguments(istringstream& iss) {
    vector<string> values(REPORT_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::FROM) {
            getline(iss, value, COMMAND_DELIMITER);
            values[0] = value;
            argument_count++;
        }
        else if(current_argument == Key::TO) {
            getline(iss, value, COMMAND_DELIMITER);
            values[1] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::TYPE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[2] = value;
            argument_count++;
        }
        argument_count++;
    }
    if(required_keys_count < REPORT_REQUIRED_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return values;
}

void System::report(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    vector<string> values = handleReportArguments(iss);
    Date to(values[1]), from;
    if(!values[0].empty())
        from = Date(values[0]);
    if(!values[2].empty()) {
        ActType type = strToActType(values[2]);
        vector<ActivityDatePair> activities = logged_in_user->gatherActivities(from, to, type);
        if(activities.size() == 0)
            throw ThereIsNoActivityToReport(EMPTY_ERROR);
        logged_in_user->report(activities);
    }
    else {
        vector<ActivityDatePair> activities = logged_in_user->gatherAllActivities(from, to);
        if(activities.size() == 0)
            throw ThereIsNoActivityToReport(EMPTY_ERROR);
        logged_in_user->report(activities);
    }
}

void System::handleGetCmd(istringstream& iss) {
    string path, q_mark;
    getline(iss, path, COMMAND_DELIMITER);
    getline(iss, q_mark, COMMAND_DELIMITER);
    if(path == Path::REPORT)
        report(iss);
    else if(path == Path::JOIN_EVENT)
        reportInvitations(iss);
    else
        throw EndpointNotFound(NOT_FOUND_ERROR);
}

void System::reportInvitations(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    if(logged_in_user->getRequests().size() == 0)
        throw ThereIsNoInvitation(EMPTY_ERROR);
    for(auto request : logged_in_user->getRequests())
        cout << request.event_id << ": \"" << request.title << "\" - " << request.date.formattedDate() << " - " << request.start_time.hour << " - " << request.end_time.hour << endl;
}


void System::handlePutCmd(istringstream& iss) {
    string path, q_mark;
    getline(iss, path, COMMAND_DELIMITER);
    getline(iss, q_mark, COMMAND_DELIMITER);
    if(path == Path::TASK)
        editTask(iss);
    else
        throw EndpointNotFound(NOT_FOUND_ERROR);
}

void System::handleRequestCmd(string& commandLine) {
    istringstream iss(commandLine);
    string reqType;
    getline(iss, reqType, COMMAND_DELIMITER);
    if(reqType == Request::POST)
        handlePostCmd(iss);
    else if(reqType == Request::GET)
        handleGetCmd(iss);
    else if(reqType == Request::PUT)
        handlePutCmd(iss);
    else if(reqType == Request::DELETE)
        handleDeleteCmd(iss);
    else
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
}

void System::editTask(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    vector<string> values = handleEditTaskArguments(iss);
    shared_ptr<Activity> task = logged_in_user->findTask(stoi(values[0]));
    if(!values[1].empty())
        task->setDate(Date(values[1]));
    if(!values[2].empty())
        task->setTime(Time(stoi(values[2])));
    if(!values[3].empty())
        task->setTitle(values[3]);
    if(!values[4].empty())
        task->setDescription(values[4]);
    cout << OK << endl;
}

vector<string> System::handleEditTaskArguments(istringstream& iss) {
    vector<string> values(EDIT_TASK_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::TASK_ID) {
            getline(iss, value, COMMAND_DELIMITER);
            if(!values.empty()) {
                values[0] = value;
                argument_count++;
                required_keys_count++;
            }
        }
        else if(current_argument == Key::DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            if(!values.empty()) {
                values[1] = value;
                argument_count++;
                required_keys_count++;
            }
        }
        else if(current_argument == Key::TIME) {
            getline(iss, value, COMMAND_DELIMITER);
            if(!values.empty()) {
                values[2] = value;
                argument_count++;
                required_keys_count++;
            }
        }
        else if(current_argument == Key::TITLE) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            if(!values.empty()) {
                values[3] = value;
                argument_count++;
                required_keys_count++;
            }
        }
        else if(current_argument == Key::DESCRIPTION) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            if(!values.empty()) {
                values[4] = value;
                argument_count++;
                required_keys_count++;
            }
        }
        argument_count++;
    }
    if(required_keys_count < EDIT_TASK_REQUIRED_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return values;
}

vector<string> System::handleAddJoinEventArguments(istringstream& iss) {
    vector<string> values(ADD_JOIN_EVENT_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::GUESTS) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            values[0] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DATE) {
            getline(iss, value, COMMAND_DELIMITER);
            values[1] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::START_TIME) {
            getline(iss, value, COMMAND_DELIMITER);
            values[2] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::END_TIME) {
            getline(iss, value, COMMAND_DELIMITER);
            values[3] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::TITLE) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            values[4] = value;
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DESCRIPTION) {
            string garbage;
            getline(iss, garbage, STRING_WRAPPER);
            getline(iss, value, STRING_WRAPPER);
            getline(iss, garbage, COMMAND_DELIMITER);
            if(!value.empty()) {
                values[5] = value;
            }
            argument_count++;
        }
        argument_count++;
    }
    if(required_keys_count < ADD_JOIN_EVENT_REQUIRED_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return values;
}

vector<string> System::parseGuests(string guests_str) {
    vector<string> guests;
    string token;
    istringstream iss(guests_str);
    while(getline(iss, token, GUESTS_DELIMITER))
        guests.push_back(token);
    return guests;
}

void System::addJoinEvent(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    vector<string> values = handleAddJoinEventArguments(iss);
    vector<string> guests_username = parseGuests(values[0]);
    vector<shared_ptr<User>> guests;
    for(auto username : guests_username)
        guests.push_back(findUser(username));
    if(guests.size() == 0)
        throw ThereIsNoGuestToCreateJoinEvent(BAD_REQUEST_ERROR);
    string title = values[4], description = values[5];
    Date date(values[1]);
    Time start_time(stoi(values[2])), end_time(stoi(values[3]));
    if(logged_in_user->hasOverlap(date, start_time, end_time))
        throw OverlapFound(OVERLAP_ERROR);
    for(auto holiday : holidays) {
        if(date == holiday)
            throw HolidayFound(HOLIDAY_ERROR);
    }
    logged_in_user->addDate(date);
    shared_ptr<Activity> join_event = make_shared<JoinEvent>(title, date, start_time, end_time, logged_in_user->getName(), description);
    logged_in_user->addPending(join_event);
    for(auto guest : guests) {
        guest->addPending(join_event);
        guest->sendJoinRequest(JoinRequest(join_event->getId(), title, date, start_time, end_time));
    }
    cout << OK << endl;
}

shared_ptr<User> System::findUser(string username) {
    for(auto user : users) {
        if(user->getName() == username)
            return user;
    }
    throw UsernameNotFound(NOT_FOUND_ERROR);
}

void System::confirmJoinEvent(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    unsigned int invitation_id = handleInvitationId(iss);
    logged_in_user->confirmJoinEvent(invitation_id);
    cout << OK << endl;
}

void System::rejectJoinEvent(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    unsigned int invitation_id = handleInvitationId(iss);
    logged_in_user->rejectJoinEvent(invitation_id);
    cout << OK << endl;
}

unsigned int System::handleInvitationId(istringstream& iss) {
    unsigned int argument_count = 0, required_keys_count = INVITATION_REQUIRED_COUNT;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::INVITATION_ID) {
            getline(iss, value, COMMAND_DELIMITER);
            required_keys_count++;
            argument_count++;
        }
        argument_count++;
    }
    if(required_keys_count < INVITATION_REQUIRED_COUNT)
        throw NotEnoughArgument(BAD_REQUEST_ERROR);
    if(argument_count % 2 == 1) 
        throw InvalidArgumentCount(BAD_REQUEST_ERROR);
    return stoi(value);
}