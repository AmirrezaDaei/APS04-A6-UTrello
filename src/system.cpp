#include "system.hpp"
#include "manual.hpp"
#include "date.hpp"

System::System(string addr) : logged_in_user(nullptr) {
    fstream file(addr);
    string line;
    getline(file, line);
    while(getline(file, line)) {
        istringstream iss(line);
        string day, month, year;
        getline(iss, day, COMMA_SEPARATOR);
        getline(iss, month, COMMA_SEPARATOR);
        getline(iss, year);
        holidays.push_back(Date(stoi(day), stoi(month), stoi(year)));
    }
}

void System::run() {
    string commandLine;
    while(getline(cin, commandLine)) {
        try {
            istringstream iss(commandLine);
            string reqType;
            getline(iss, reqType, ' ');
            if(reqType == "POST") {
                handlePost(iss);
            }
            else if(reqType == "GET") {
                // handleGet();
            }
            else if(reqType == "PUT") {
                // handlePut();
            }
            else if(reqType == "DELETE") {
                // handleDelete();
            }
            else {
                throw runtime_error(BAD_REQUEST_ERROR);
            }
        }
        catch (exception& ex) {
            cin.clear();
            cout << ex.what() << endl;
        }
        // catch (exception& ex) {
        //     cout << ex.what() << endl;
        // }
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
            else {
                cout << PERMISSION_DENIED_ERROR << endl;
                return nullptr;
            }
        }
    }
    cout << NOT_FOUND_ERROR << endl;
    return nullptr;
}

void System::handlePost(istringstream& iss) {
    string endpoint, q_mark;
    getline(iss, endpoint, ' ');
    getline(iss, q_mark, ' ');
    if(endpoint == "signup")
        signup(iss);
}

void System::signup(istringstream& iss) {
    string username, password;
    getline(iss, username, ' ');
    getline(iss, password, ' ');
    if(isAnyUserLoggedIn()) {
        throw runtime_error(PERMISSION_DENIED_ERROR);
    }
    else {
        try {
            logged_in_user = make_shared<User>(username, password);
            users.push_back(logged_in_user);
            cout << OK << endl;
        }
        catch(exception& ex) {
            cout << ex.what() << endl;
        }
    }
}
