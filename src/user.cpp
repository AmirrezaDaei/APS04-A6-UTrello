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
 
vector<ActivityDatePair> User::gatherActivities(Date from, Date to, ActType type) {
    vector<ActivityDatePair> gathered_activities;
    if(type == ActType::TASK || type == ActType::NORMAL_EVENT || type == ActType::JOIN_EVENT) {
        for(auto activity : activities) {
            if(activity->getType() == type) {
                if(from <= activity->getDate() && activity->getDate() <= to)
                    gathered_activities.emplace_back(activity, activity->getDate());
            }
        }
    }
    else if(type == ActType::PERIODIC_EVENT) {
        for(auto activity : activities) {
            if(activity->getType() == ActType::PERIODIC_EVENT) {
                for (const auto date : activity->getDates()) {
                    if (from <= date && date <= to)
                        gathered_activities.emplace_back(activity, date);
                }
            }
        }
    }
    return gathered_activities;
}

vector<ActivityDatePair> User::gatherAllActivities(Date from, Date to) {
    vector<ActivityDatePair> gathered_activities;
    for(auto activity : activities) {
        if(activity->getType() == ActType::TASK || activity->getType() == ActType::NORMAL_EVENT || activity->getType() == ActType::JOIN_EVENT) {
            if(from <= activity->getDate() && activity->getDate() <= to)
                gathered_activities.emplace_back(activity, activity->getDate());
        }
        else if(activity->getType() == ActType::PERIODIC_EVENT) {
            for (const auto& date : activity->getDates()) {
                if (from <= date && date <= to)
                    gathered_activities.emplace_back(activity, date);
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

void User::addHostedPending(shared_ptr<Activity> join_event) {
    hosted_pending.push_back(join_event);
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
    shared_ptr<Activity> join_event = *it;
    bool overlap = hasOverlap(join_event->getDate(), join_event->getTime(), join_event->getEndTime());
    pending.erase(it);
    DeleteJoinRequest(id);
    if(overlap)
        throw OverlapFound(OVERLAP_ERROR);
    join_event->makeAccepted();
    activities.push_back(join_event);
}

void User::rejectJoinEvent(unsigned int id) {
    auto it = findJoinEvent(id);
    pending.erase(it);
    DeleteJoinRequest(id);
}

void User::DeleteJoinRequest(unsigned int id) {
    for(auto it = requests.begin(); it != requests.end();) {
        if((*it).event_id == id) {
            it = requests.erase(it);
            return;
        }
        else
            ++it;
    }
    throw JoinEventNotFound(NOT_FOUND_ERROR);
}

void User::assignConfirmedEvents() {
    for(auto it = hosted_pending.begin(); it != hosted_pending.end();) {
        if((*it)->isConfirmed()) {
            activities.push_back(*it);
            it = hosted_pending.erase(it);
        }
        else
            ++it;
    }
}