#ifndef TIME_HPP
#define TIME_HPP

#include "manual.hpp"
#include "error.hpp"

class Time {
public:
    unsigned int hour;
    Time(unsigned int h);
    bool isTimeValid(unsigned int h);
    bool hasTimeConflict(Time end_time1, Time start_time2, Time end_time2);
    Time operator+(unsigned int duration);
};

#endif 