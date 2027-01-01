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

bool Time::hasTimeConflict(Time end_time1, Time start_time2, Time end_time2) {
    return hour < end_time2.hour && start_time2.hour < end_time1.hour;
}

Time Time::operator+(unsigned int duration) {
    Time result = *this;
    result.hour = hour + duration;
    return result;
}
