#ifndef EVENT_HPP
#define EVENT_HPP

#include "activity.hpp"

struct JoinRequest {
    unsigned int event_id;
    string title;
    Date date;
    Time start_time;
    Time end_time;

    JoinRequest(unsigned int id_, const string title_, const Date date_, const Time start_time_, const Time end_time_)
        : event_id(id_), title(title_), date(date_), start_time(start_time_), end_time(end_time_) {}
};

class Event : public Activity {
protected:
    Time start_time;
    Time end_time;
public:
    Event(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_ = "");
    virtual unsigned int getTime() = 0;
    virtual unsigned int getEndTime() = 0;
    virtual void print(Date date) = 0;
    virtual void makeAccepted() {};
};

class NormalEvent : public Event {
public:
    NormalEvent(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_ = "");
    virtual void print(Date date);
    virtual unsigned int getTime() {return start_time.hour;}
    virtual unsigned int getEndTime() {return end_time.hour;}
};

class PeriodicEvent : public Event {
private:
    vector<Date> dates;
    PeriodType period_type;
public:
    PeriodicEvent(string title_, Date start_date_, vector<Date> dates_, Time h,unsigned int duration_, PeriodType period_type_, unsigned int id_, string description_ = "");
    virtual void print(Date date);
    virtual unsigned int getTime() {return start_time.hour;}
    vector<Date> getDates() {return dates;}
    virtual unsigned int getEndTime() {return end_time.hour;}
};

class JoinEvent : public Event {
private:
    string host;
    bool is_confirmed = false;
    static unsigned int join_event_id;
public:
    JoinEvent(string title_, Date start_date_, Time start_time_, Time end_time_, string host_, string description_ = "");
    virtual void print(Date date);
    virtual unsigned int getTime() {return start_time.hour;}
    virtual unsigned int getEndTime() {return end_time.hour;}
    virtual void makeAccepted() {is_confirmed = true;}
    virtual bool isConfirmed() {return is_confirmed;}
    virtual string getHost() {return host;}
};

#endif