#include "time.hpp"

Time::Time(unsigned int h) {
    if(!isTimeValid(h))
        throw InvalidTime(BAD_REQUEST_ERROR);
    hour = h;
}

bool Time::isTimeValid(unsigned int h) {
    if(h < MIN_HOUR || h > MAX_HOUR)
        return false;
    return true;
}

Time Time::operator+(unsigned int duration) {
    return Time(hour + duration);
}
