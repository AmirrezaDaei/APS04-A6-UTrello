#ifndef USER_HPP
#define USER_HPP

#include "manual.hpp"
#include "activity.hpp"
#include "task.hpp"
#include "event.hpp"

struct ActivityDatePair {
    shared_ptr<Activity> activity;
    Date date;

    ActivityDatePair(shared_ptr<Activity> activity_, const Date date_)
        : activity(move(activity_)), date(date_) {}
};

class User {
private:
    unsigned int id;
    string name;
    string password;
    vector<shared_ptr<Activity>> activities;
    vector<shared_ptr<Activity>> pending;
    vector<shared_ptr<Activity>> hosted_pending;
    vector<JoinRequest> requests;
    unsigned int next_task_id = 1;
    unsigned int next_normal_event_id = 1;
    unsigned int next_periodic_event_id = 1;

    static unsigned int unique_id;
    static unsigned int setNextId() {return unique_id++;}
public:
    User(string name, string password);
    string getName() {return name;}
    unsigned int getTaskId() {return next_task_id;}
    unsigned int getNormalEventId() {return next_normal_event_id;}
    unsigned int getPeriodicEventId() {return next_periodic_event_id;}
    bool isPasswordOk(string password);
    void addActivity(shared_ptr<Activity> activity);
    void deleteTask(unsigned int id);
    bool hasOverlap(Date date, Time start_time, Time end_time);
    vector<ActivityDatePair> gatherActivities(Date from, Date to, ActType type);
    vector<ActivityDatePair> gatherAllActivities(Date from, Date to);
    void report(vector<ActivityDatePair>& activity_pairs);
    static bool compareActivityPairs(const ActivityDatePair& a, const ActivityDatePair& b);
    shared_ptr<Activity> findTask(unsigned int id);
    void sendJoinRequest(JoinRequest request);
    void addPending(shared_ptr<Activity> join_event);
    void addHostedPending(shared_ptr<Activity> join_event);
    vector<shared_ptr<Activity>>::iterator findJoinEvent(unsigned int id);
    void confirmJoinEvent(unsigned int id);
    void rejectJoinEvent(unsigned int id);
    void DeleteJoinRequest(unsigned int id);
    void assignConfirmedEvents();
    vector<JoinRequest> getRequests() {return requests;};
};

#endif