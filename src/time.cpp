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
    unsigned int start_time1 = hour;
    if((start_time2.hour <= start_time1 && start_time1 < end_time2.hour) || 
        (start_time2.hour < end_time1.hour && end_time1.hour <= end_time2.hour) ||
        (start_time1 <= start_time2.hour && end_time1.hour >= end_time2.hour))
        return true;
    return false;
}

Time Time::operator+(unsigned int duration) {
    return Time(hour + duration);
}
