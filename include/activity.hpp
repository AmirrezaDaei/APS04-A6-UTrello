#ifndef ACTIVITY_HPP
#define ACTIVITY_HPP

#include "manual.hpp"
#include "date.hpp"
#include "time.hpp"

class Activity {
protected:
    unsigned int id;
    string title;
    ActType activity_type;
    Date start_date;
    string description;
public:
    Activity(string title_, Date start_date_, unsigned int id_, string description_);
    virtual ~Activity() = default;
    unsigned int getId() {return id;}
    ActType getType() {return activity_type;}
    Date getDate() {return start_date;} 
    virtual void print(Date date) = 0;
    virtual unsigned int getTime() = 0;
    virtual unsigned int getEndTime() = 0;
    unsigned int priority();
    void setTitle(string title_) {title = title_;}
    void setDescription(string description_) {description = description_;}
    void setDate(Date date_) {start_date = date_;}
    virtual vector<Date> getDates() {return {start_date};}
    virtual void makeAccepted() {};
    virtual void setTime(Time time_) {};
    virtual bool isConfirmed() {return false;}
    virtual string getHost() {return "hey";}
};

#endif