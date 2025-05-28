#ifndef TASK_HPP
#define TASK_HPP

#include "manual.hpp"
#include "date.hpp"
#include "time.hpp"

class Activity {
private:
    unsigned int id;
    string title;
    Date start_date;
    Time hour;
    string description;
public:
    Activity(string title_, Date start_date_, Time h, string description_);
    Activity(string title_, Date start_date_, Time h);
};

#endif