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
    Activity(string title_, Date start_date_, Time h, unsigned int id_, string description_);
    unsigned int getId() {return id;}
    string getTitle() {return title;};
    string getDescription() {return description;};
};

class Task : public Activity {
public:
    Task(string title_, Date start_date_, Time h, unsigned int id_, string description_ = "") : Activity(title_, start_date_, h, id_, description_) {}
};

#endif