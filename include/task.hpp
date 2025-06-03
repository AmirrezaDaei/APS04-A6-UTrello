#ifndef TASK_HPP
#define TASK_HPP

#include "activity.hpp"

class Task : public Activity {
private:
    Time time;
public:
    Task(string title_, Date start_date_, Time h, unsigned int id_, string description_ = "");
    virtual void print(Date date);
    virtual unsigned int getTime() {return time.hour;}
    virtual unsigned int getEndTime() {return time.hour;}
    virtual void setTime(Time time_) {time = time_;}
};

#endif