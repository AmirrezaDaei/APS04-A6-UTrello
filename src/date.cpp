#include "date.hpp"

Date::Date() {
    day = BASE_DAY;
    month = BASE_MONTH;
    year = BASE_MONTH;
    time = BASE_TIME;
    weekday = Weekday::Friday;
}

Date::Date(unsigned int d, unsigned int m, unsigned int y) {
    day = d;
    month = m;
    year = y;
    time = BASE_TIME;
    weekday = setWeekday(d, m, y);
}

Date::Date(unsigned int d, unsigned int m, unsigned int y, unsigned int h) {
    day = d;
    month = m;
    year = y;
    if(h < MIN_HOUR || h > MAX_HOUR)
        throw runtime_error(BAD_REQUEST_ERROR);
    time = h;
}

inline unsigned int Date::daysFromBaseDate(unsigned int d, unsigned int m, unsigned int y) {
    return (y - BASE_YEAR) * YEAR + (m - BASE_MONTH) * MONTH + (d - BASE_DAY);
}

inline Weekday Date::setWeekday(unsigned d, unsigned int m, unsigned int y) {
    return static_cast<Weekday>(static_cast<int>(Weekday::Friday) + (daysFromBaseDate(d, m, y) % 7));
}

Weekday Date::strToWeekday(string str) {
    if(str == SATURDAY)
        return Weekday::Saturday;
    if(str == SUNDAY)
        return Weekday::Sunday;
    if(str == MONDAY)
        return Weekday::Monday;
    if(str == TUESDAY)
        return Weekday::Tuesday;
    if(str == WEDNESDAY)
        return Weekday::Wednesday;
    if(str == THURSDAY)
        return Weekday::Thursday;
    if(str == FRIDAY)
        return Weekday::Friday;
    else
        throw runtime_error(BAD_REQUEST_ERROR);
}