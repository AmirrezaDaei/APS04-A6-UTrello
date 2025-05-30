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
    string description;
public:
    Activity(string title_, Date start_date_, unsigned int id_, string description_);
    virtual ~Activity() = default;
    unsigned int getId() {return id;}
    ActType getType() {return type;}
    Date getDate() {return start_date;}
};

#endif