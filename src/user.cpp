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