#include "user.hpp"

unsigned int User::unique_id = 1;

User::User(string name_, string password_) {
    name = name_;
    password = password_;
    id = setNextId();
}

bool User::isPasswordOk(string password_) {
    if(password == password_)
        return true;
    return false;
}

void User::addActivity(shared_ptr<Activity> activity) {
    activities.push_back(activity);
    next_task_id++;
}

void User::deleteTask(unsigned int id) {
    for(auto it = activities.begin(); it != activities.end(); it++) {
        if((*it)->getType() == ActType::TASK && (*it)->getId() == id) {
            activities.erase(it);
            cout << OK << endl;
            return;
        }
    }
    throw TaskNotFound(NOT_FOUND_ERROR);
}