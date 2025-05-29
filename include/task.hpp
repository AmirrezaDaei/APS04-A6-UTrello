#ifndef TASK_HPP
#define TASK_HPP

#include "activity.hpp"

class Task : public Activity {
private:
    Time hour;
public:
    Task(string title_, Date start_date_, Time h, unsigned int id_, string description_ = "");
};

#endif