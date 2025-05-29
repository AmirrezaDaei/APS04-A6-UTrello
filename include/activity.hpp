#ifndef ACTIVITY_HPP
#define ACTIVITY_HPP

#include "manual.hpp"
#include "date.hpp"
#include "time.hpp"

class Activity {
protected:
    unsigned int id;
    string title;
    ActType type;
    Date start_date;
    Time hour;
    string description;
public:
    Activity(string title_, Date start_date_, Time h, unsigned int id_, string description_);
    // virtual ~Activity() = default;
    // virtual void hello() = 0;
    unsigned int getId() {return id;}
    ActType getType() {return type;}
    string getTitle() {return title;}; // 
};

class Task : public Activity {
public:
    Task(string title_, Date start_date_, Time h, unsigned int id_, string description_ = "") : Activity(title_, start_date_, h, id_, description_) {type = ActType::TASK;}
    // ~Task();
    // void hello();
};

#endif