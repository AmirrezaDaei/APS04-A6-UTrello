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

bool User::hasOverlap(Date date, Time start_time, Time end_time) {
    for(auto activity : activities) {
        auto event = dynamic_pointer_cast<Event>(activity);
        if(event == nullptr) {
            continue;
        }
        if(event->getType() == ActType::NORMAL_EVENT) {
            if(date.isEqual(event->getDate()) && start_time.hasTimeConflict(end_time, event->getStartTime(), event->getEndTime()))
                return true;
        }
        if(event->getType() == ActType::PERIODIC_EVENT) {
            auto periodic_event = dynamic_pointer_cast<PeriodicEvent>(event);
            for(Date event_date : periodic_event->getDates()) {
                if(date.isEqual(event_date) && start_time.hasTimeConflict(end_time, periodic_event->getStartTime(), periodic_event->getEndTime()))
                    return true;
            }
        }
    }
    return false;
}

void User::addDate(Date date) {
    event_dates.push_back(date);
}