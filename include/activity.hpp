#ifndef TASK_HPP
#define TASK_HPP

#include "manual.hpp"
#include "date.hpp"
#include "time.hpp"

class Activity {
protected:
    unsigned int id;
    string title;
    Date start_date;
    Time hour;
    string description;
public:
    Activity(string title_, Date start_date_, Time h, string description_);
    Activity(string title_, Date start_date_, Time h);
};

class Task : public Activity {
public:
    Task(string title_, Date start_date_, Time h, string description_) : Activity(title_, start_date_, h, description_) {}
    Task(string title_, Date start_date_, Time h) : Activity(title_, start_date_, h) {}
};

#endif