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
    if(activity->getType() == ActType::TASK)
        next_task_id++;
    if(activity->getType() == ActType::NORMAL_EVENT)
        next_normal_event_id++;
    if(activity->getType() == ActType::PERIODIC_EVENT)
        next_periodic_event_id++;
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
        if(activity->getType() == ActType::NORMAL_EVENT || activity->getType() == ActType::JOIN_EVENT) {
            if(date == activity->getDate() && start_time.hasTimeConflict(end_time, activity->getTime(), activity->getEndTime()))
                return true;
        }
        if(activity->getType() == ActType::PERIODIC_EVENT) {
            for(Date event_date : activity->getDates()) {
                if(date == event_date && start_time.hasTimeConflict(end_time, activity->getTime(), activity->getEndTime()))
                    return true;
            }
        }
    }
    return false;
}

void User::addDate(Date date) {
    event_dates.push_back(date);
}

vector<ActivityDatePair> User::gatherActivities(Date from, Date to, ActType type) {
    vector<ActivityDatePair> gathered_activities;
    if(type == ActType::TASK) {
        for(auto activity : activities) {
            if(activity->getType() == ActType::TASK) {
                shared_ptr<Task> task = dynamic_pointer_cast<Task>(activity);
                if(from <= task->getDate() && task->getDate() <= to)
                    gathered_activities.emplace_back(task, task->getDate());
            }
        }
    }
    else if(type == ActType::NORMAL_EVENT) {
        for(auto activity : activities) {
            if(activity->getType() == ActType::NORMAL_EVENT) {
                shared_ptr<NormalEvent> normal_event = dynamic_pointer_cast<NormalEvent>(activity);
                if(from <= normal_event->getDate() && normal_event->getDate() <= to)
                    gathered_activities.emplace_back(normal_event, normal_event->getDate());
            }
        }
    }
    else if(type == ActType::PERIODIC_EVENT) {
        for(auto activity : activities) {
            if(activity->getType() == ActType::PERIODIC_EVENT) {
                shared_ptr<PeriodicEvent> periodic_event = dynamic_pointer_cast<PeriodicEvent>(activity);
                for (const auto date : periodic_event->getDates()) {
                    if (from <= date && date <= to)
                        gathered_activities.emplace_back(periodic_event, date);
                }
            }
        }
    }
    return gathered_activities;
}

vector<ActivityDatePair> User::gatherAllActivities(Date from, Date to) {
    vector<ActivityDatePair> gathered_activities;
    for(auto activity : activities) {
        if(activity->getType() == ActType::TASK) {
            shared_ptr<Task> task = dynamic_pointer_cast<Task>(activity);
            if(from <= task->getDate() && task->getDate() <= to)
                gathered_activities.emplace_back(task, task->getDate());
        }
        else if(activity->getType() == ActType::NORMAL_EVENT) {
            shared_ptr<NormalEvent> normal_event = dynamic_pointer_cast<NormalEvent>(activity);
            if(from <= normal_event->getDate() && normal_event->getDate() <= to)
                gathered_activities.emplace_back(normal_event, normal_event->getDate());
        }
        else if(activity->getType() == ActType::PERIODIC_EVENT) {
            shared_ptr<PeriodicEvent> periodic_event = dynamic_pointer_cast<PeriodicEvent>(activity);
            for (const auto& date : periodic_event->getDates()) {
                if (from <= date && date <= to)
                    gathered_activities.emplace_back(periodic_event, date);
            }
        }
    }
    return gathered_activities;
} 

void User::report(vector<ActivityDatePair>& activity_pairs) {
    sort(activity_pairs.begin(), activity_pairs.end(), compareActivityPairs);
    for(auto activity_pair : activity_pairs) {
        activity_pair.activity->print(activity_pair.date);
    }
}

bool User::compareActivityPairs(const ActivityDatePair& a, const ActivityDatePair& b) {
    if(a.date != b.date)
        return a.date < b.date;
    if(a.activity->getTime() != b.activity->getTime())
        return a.activity->getTime() < b.activity->getTime();
    if(a.activity->priority() != b.activity->priority())
        return a.activity->priority() < b.activity->priority();
    return a.activity->getId() < b.activity->getId();
}

shared_ptr<Activity> User::findTask(unsigned int id) {
    for(auto activity : activities)
        if(activity->getType() == ActType::TASK && activity->getId() == id)
            return activity;
    throw TaskNotFound(NOT_FOUND_ERROR);
}

void User::sendJoinRequest(JoinRequest request) {
    requests.push_back(request);
}

void User::addPending(shared_ptr<Activity> join_event) {
    pending.push_back(join_event);
}

vector<shared_ptr<Activity>>::iterator User::findJoinEvent(unsigned int id) {
    for(auto it = pending.begin(); it != pending.end(); it++) {
        if((*it)->getId() == id)
            return it;
    }
    throw JoinEventNotFound(NOT_FOUND_ERROR);
}

void User::confirmJoinEvent(unsigned int id) {
    auto it = findJoinEvent(id);
    if(hasOverlap((*it)->getDate(), (*it)->getTime(), (*it)->getEndTime()))
        throw OverlapFound(OVERLAP_ERROR);
    (*it)->makeAccepted();
    DeleteJoinRequest(id);
}

void User::DeleteJoinRequest(unsigned int id) {
    for(auto it = requests.begin(); it != requests.end(); it++) {
        if((*it).event_id == id)
            requests.erase(it);
    }
    throw JoinEventNotFound(NOT_FOUND_ERROR);
}