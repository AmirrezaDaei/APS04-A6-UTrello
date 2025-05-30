#ifndef TIME_HPP
#define TIME_HPP

#include "manual.hpp"
#include "error.hpp"

class Time {
private:
    unsigned int hour;
public:
    Time(unsigned int h);
    bool isTimeValid(unsigned int h);
    bool hasTimeConflict(Time start_time, Time end_time, Time start_time2, Time end_time2);
    Time operator+(unsigned int duration);
};

#endif 