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
    else if(path == "print") { // temp
        for(auto event : logged_in_user->getEventDates())
            cout << event.formattedDate() << " " << static_cast<int>(event.getWeekday()) << endl;
    }
    else
        throw EndpointNotFound(NOT_FOUND_ERROR);
}

vector<string> System::handleSigningArguments(istringstream&  iss) {
    vector<string> values(SIGNING_ARGUMENTS_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::USERNAME) {
            getline(iss, value, COMMAND_DELIMITER);
            values[0] = value.substr(1, value.size() - 2);
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::PASSWORD) {
            getline(iss, value, COMMAND_DELIMITER);
            values[1] = value.substr(1, value.size() - 2);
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
            getline(iss, value, COMMAND_DELIMITER);
            values[2] = value.substr(1, value.size() - 2);
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DESCRIPTION) {
            getline(iss, value, COMMAND_DELIMITER);
            if(!value.empty()) {
                values[3] = value.substr(1, value.size() - 2);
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
    if(isAnyUserLoggedIn()) {
        if(path == Path::TASK)
            deleteTask(iss);
    }
    else 
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
}

unsigned int System::handleDeleteTaskCmd(istringstream& iss) {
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
    unsigned task_id = handleDeleteTaskCmd(iss);
    logged_in_user->deleteTask(task_id);
}

string handlePeriodicEventType(istringstream iss) {
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::TYPE) {
            getline(iss, value, COMMAND_DELIMITER);
            return value;
        }
    }
    throw invalid_argument(BAD_REQUEST_ERROR);
}

vector<string> System::handleAddNormalEventCmd(istringstream& iss) {
    vector<string> values(ADD_NORMAL_EVENT_COUNT);
    unsigned int argument_count = 0, required_keys_count = 0;
    string current_argument, value;
    while(getline(iss, current_argument, COMMAND_DELIMITER)) {
        if(current_argument == Key::START_DATE) {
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
            getline(iss, value, COMMAND_DELIMITER);
            values[3] = value.substr(1, value.size() - 2);
            argument_count++;
            required_keys_count++;
        }
        else if(current_argument == Key::DESCRIPTION) {
            getline(iss, value, COMMAND_DELIMITER);
            if(!value.empty()) {
                values[4] = value.substr(1, value.size() - 2);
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
    vector<string> values = handleAddNormalEventCmd(iss);
    string title = values[3], description = values[4];
    unsigned int duration = stoi(values[2]);
    Date start_date(values[0]);
    Time start_time(stoi(values[1])), end_time(Time(stoi(values[1])) + duration);
    for(auto holiday : holidays) {
        if(start_date.isEqual(holiday))
            throw HolidayFound(HOLIDAY_ERROR);
    }
    if(logged_in_user->hasOverlap(start_date, start_time, end_time))
        throw OverlapFound(OVERLAP_ERROR);
    logged_in_user->addDate(start_date);
    shared_ptr<Activity> normal_event = make_shared<NormalEvent>(title, start_date, start_time, duration, logged_in_user->getNormalEventId(), description);
    logged_in_user->addActivity(normal_event);
    cout << OK << endl;
}

void System::addPeriodicEvent(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    string start_date_str, end_date_str, start_time_str, duration_str, type, title, description;
    getline(iss, start_date_str, COMMAND_DELIMITER);
    getline(iss, end_date_str, COMMAND_DELIMITER);
    getline(iss, start_time_str, COMMAND_DELIMITER);
    getline(iss, duration_str, COMMAND_DELIMITER);
    getline(iss, type, COMMAND_DELIMITER);
    getline(iss, title, COMMAND_DELIMITER);
    getline(iss, description, COMMAND_DELIMITER);
    bool holiday_found = false;
    if(type == PeriodTypeName::DAILY) {
        Date start_date(start_date_str), current_date(start_date_str), end_date(end_date_str), decoy_end_date(end_date_str);
        Time start_time(stoi(start_time_str)), end_time(Time(stoi(start_time_str)) + stoi(duration_str));
        vector<Date> dates;
        while(current_date <= decoy_end_date) {
            if(logged_in_user->hasOverlap(current_date, start_time, end_time))
                throw OverlapFound(OVERLAP_ERROR);
            current_date.advanceByOneDay();
        }
        current_date = Date(start_date_str);
        while(current_date <= decoy_end_date) {
            if(doesEventContactsHoliday(current_date, dates))
                holiday_found = true;
            current_date.advanceByOneDay();
        }
        shared_ptr<Activity> periodic_event = make_shared<PeriodicEvent>(title, start_date, dates, start_time, stoi(duration_str), logged_in_user->getPeriodicEventId(), description);
        logged_in_user->addActivity(periodic_event);
        if(holiday_found)
            throw HolidayFound(HOLIDAY_ERROR);
        cout << OK << endl;
    }

    else if(type == PeriodTypeName::WEEKLY) {
        vector<Weekday> weekdays = {Weekday::Saturday, Weekday::Friday}; // temp
        Date start_date(start_date_str), current_date(start_date_str), end_date(end_date_str), decoy_end_date(end_date_str);
        Time start_time(stoi(start_time_str)), end_time(Time(stoi(start_time_str)) + stoi(duration_str));
        vector<Date> dates;
        while(current_date <= decoy_end_date) {
            for(Weekday weekday : weekdays) {
                if(current_date.getWeekday() == weekday) {
                    if(logged_in_user->hasOverlap(current_date, start_time, end_time))
                        throw OverlapFound(OVERLAP_ERROR);
                }
            }
            current_date.advanceByOneDay();
        }
        current_date = Date(start_date_str);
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
        shared_ptr<Activity> periodic_event = make_shared<PeriodicEvent>(title, start_date, dates, start_time, stoi(duration_str), logged_in_user->getPeriodicEventId(), description);
        logged_in_user->addActivity(periodic_event);
        if(holiday_found)
            throw HolidayFound(HOLIDAY_ERROR);
        cout << OK << endl;
    }

    else if(type == PeriodTypeName::MONTHLY) {
        unsigned int day = 13;
        Date start_date(start_date_str), current_date(start_date_str), end_date(end_date_str), decoy_end_date(end_date_str);
        Time start_time(stoi(start_time_str)), end_time(Time(stoi(start_time_str)) + stoi(duration_str));
        vector<Date> dates;
        while(current_date <= decoy_end_date) {
            if(current_date.getDay() == day) {
                if(logged_in_user->hasOverlap(current_date, start_time, end_time))
                    throw OverlapFound(OVERLAP_ERROR);
            }
            current_date.advanceByOneDay();
        }
        current_date = Date(start_date_str);
        while(current_date <= decoy_end_date) {
            if(current_date.getDay() == day) {
                if(doesEventContactsHoliday(current_date, dates))
                    holiday_found = true;
            }
            current_date.advanceByOneDay();
        }
        shared_ptr<Activity> periodic_event = make_shared<PeriodicEvent>(title, start_date, dates, start_time, stoi(duration_str), logged_in_user->getPeriodicEventId(), description);
        logged_in_user->addActivity(periodic_event);
        if(holiday_found)
            throw HolidayFound(HOLIDAY_ERROR);
        cout << OK << endl;
    }
}

bool System::doesEventContactsHoliday(Date& date, vector<Date>& dates) {
    for(auto holiday : holidays) {
        if(date.isEqual(holiday)) 
            return true;
    }
    dates.push_back(date);
    logged_in_user->addDate(date);
    return false;
}

void System::report(istringstream& iss) {

}

void System::handleGetCmd(istringstream& iss) {
    string path, q_mark;
    getline(iss, path, COMMAND_DELIMITER);
    getline(iss, q_mark, COMMAND_DELIMITER);
    if(path == Path::REPORT)
        report(iss);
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
    else if(reqType == Request::PUT) {
        // handlePut();
    }
    else if(reqType == Request::DELETE)
        handleDeleteCmd(iss);
    else
        throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
}