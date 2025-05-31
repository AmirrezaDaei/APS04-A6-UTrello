#ifndef EVENT_HPP
#define EVENT_HPP

#include "activity.hpp"

class Event : public Activity {
protected:
    Time start_time;
    Time end_time;
public:
    Event(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_ = "");
    Time getStartTime() {return start_time;}
    Time getEndTime() {return end_time;}
};

class NormalEvent : public Event {
public:
    NormalEvent(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_ = "");
};

class PeriodicEvent : public Event {
private:
    vector<Date> dates;
    PeriodType period_type;
public:
    // daily
    PeriodicEvent(string title_, Date start_date_, vector<Date> dates_, Time h, unsigned int duration_, unsigned int id_, string description_ = "");
    vector<Date> getDates() {return dates;}
    // PeriodicEvent(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_ = "")
};

#endif