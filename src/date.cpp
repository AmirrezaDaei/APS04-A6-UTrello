#include "date.hpp"

Date::Date() {
    day = BASE_DAY;
    month = BASE_MONTH;
    year = BASE_MONTH;
    time = BASE_TIME;
    weekday = Weekday::Friday;
}

Date::Date(unsigned int d, unsigned int m, unsigned int y) {
    if(!isDateValid(d, m, y))
        throw InvalidDate(BAD_REQUEST_ERROR);
    day = d;
    month = m;
    year = y;
    time = BASE_TIME;
    weekday = setWeekday(d, m, y);
}

Date::Date(unsigned int d, unsigned int m, unsigned int y, unsigned int h) {
    if(!isTimeValid(h))
        throw InvalidTime(BAD_REQUEST_ERROR);
    if(!isDateValid(d, m, y))
        throw InvalidDate(BAD_REQUEST_ERROR);
    day = d;
    month = m;
    year = y;
    time = h;
}

inline unsigned int Date::daysFromBaseDate(unsigned int d, unsigned int m, unsigned int y) {
    return (y - BASE_YEAR) * YEAR + (m - BASE_MONTH) * MONTH + (d - BASE_DAY);
}

inline Weekday Date::setWeekday(unsigned d, unsigned int m, unsigned int y) {
    return static_cast<Weekday>(static_cast<int>(Weekday::Friday) + (daysFromBaseDate(d, m, y) % 7));
}

bool Date::isDateValid(unsigned int d, unsigned int m, unsigned int y) {
    if(y < BASE_YEAR || m < 1 || m > 12 || d < 1 || d > MONTH)
        return false;
    return true;
}

bool Date::isTimeValid(unsigned int h) {
    if(h < MIN_HOUR || h > MAX_HOUR)
        return false;
    return true;
}