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
    Time operator+(unsigned int duration);
};

#endif 