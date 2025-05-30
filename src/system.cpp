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
            istringstream iss(commandLine);
            string reqType;
            getline(iss, reqType, COMMAND_DELIMITER);
            if(reqType == POST_REQ) {
                handlePost(iss);
            }
            else if(reqType == GET_REQ) {
                // handleGet();
            }
            else if(reqType == PUT_REQ) {
                // handlePut();
            }
            else if(reqType == DELETE_REQ) {
                handleDelete(iss);
            }
            else {
                throw InvalidHTTPRequest(BAD_REQUEST_ERROR);
            }
        }
        catch (InvalidHTTPRequest& ex) {
            cin.clear();
            cout << ex.what() << endl;
        }
        catch (runtime_error& ex) {
            cout << ex.what() << endl;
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

void System::handlePost(istringstream& iss) {
    string endpoint, q_mark;
    getline(iss, endpoint, COMMAND_DELIMITER);
    getline(iss, q_mark, COMMAND_DELIMITER);
    if(endpoint == "signup")
        signup(iss);
    else if(endpoint == "logout")
        logout();
    else if(endpoint == "login")
        login(iss);
    else if(endpoint == "task")
        addTask(iss);
    else if(endpoint == "event")
        addNormalEvent(iss);
    else
        throw EndpointNotFound(NOT_FOUND_ERROR);
}

void System::signup(istringstream& iss) {
    string username, password;
    getline(iss, username, COMMAND_DELIMITER);
    getline(iss, password, COMMAND_DELIMITER);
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
    string username, password;
    getline(iss, username, COMMAND_DELIMITER);
    getline(iss, password, COMMAND_DELIMITER);
    if(isAnyUserLoggedIn())
        throw UserAlreadyLoggedIn(PERMISSION_DENIED_ERROR);
    logged_in_user = findUser(username, password);
    cout << OK << endl;
}

void System::addTask(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    string date, time, title, description;
    getline(iss, date, COMMAND_DELIMITER);
    getline(iss, time, COMMAND_DELIMITER);
    getline(iss, title, COMMAND_DELIMITER);
    getline(iss, description, COMMAND_DELIMITER);
    Date start_date(date);
    shared_ptr<Activity> activity = make_shared<Task>(title, start_date, Time(stoi(time)), logged_in_user->getTaskId(), description);
    logged_in_user->addActivity(activity);
    cout << OK << endl;
}

void System::handleDelete(istringstream& iss) {
    string endpoint, q_mark;
    getline(iss, endpoint, COMMAND_DELIMITER);
    getline(iss, q_mark, COMMAND_DELIMITER);
    if(isAnyUserLoggedIn()) {
        if(endpoint == "task")
            deleteTask(iss);
    }
    else 
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
}

void System::deleteTask(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    string taskId;
    getline(iss, taskId);
    logged_in_user->deleteTask(stoi(taskId));
}

void System::addNormalEvent(istringstream& iss) {
    if(!isAnyUserLoggedIn())
        throw ThereIsNoLoggedInUser(PERMISSION_DENIED_ERROR);
    string date, start_time, duration, title, description;
    getline(iss, date, COMMAND_DELIMITER);
    getline(iss, start_time, COMMAND_DELIMITER);
    getline(iss, duration, COMMAND_DELIMITER);
    getline(iss, title, COMMAND_DELIMITER);
    getline(iss, description, COMMAND_DELIMITER);
    Date start_date(date);
    for(auto holiday : holidays) {
        if(start_date.isEqual(holiday))
            throw HolidayFound(HOLIDAY_ERROR);
    }
    // temp
    if(logged_in_user->hasOverlap(start_date, Time(stoi(start_time)), Time(stoi(start_time)) + stoi(duration)))
        throw OverlapFound(OVERLAP_ERROR);
    shared_ptr<Activity> activity = make_shared<NormalEvent>(title, start_date, Time(stoi(start_time)), stoi(duration), logged_in_user->getNormalEventId(), description);
    logged_in_user->addActivity(activity);
    cout << OK << endl;
}