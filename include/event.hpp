#ifndef EVENT_HPP
#define EVENT_HPP

#include "activity.hpp"

class Event : public Activity {
protected:
    Time start_time;
    Time end_time;
public:
    Event(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_ = "");
};

class NormalEvent : public Event {
public:
    NormalEvent(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_ = "");
};

#endif