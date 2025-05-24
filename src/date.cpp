#include "date.hpp"

Date::Date() {
    day = 1;
    month = 1;
    year = 1404;
    time = 0;
    weekday = Weekday::Friday;
}

Date::Date(unsigned int d, unsigned int m, unsigned int y) {
    day = d;
    month = m;
    year = y;
    time = 0;
    weekday = setWeekday(d, m, y);
}

Date::Date(unsigned int d, unsigned int m, unsigned int y, unsigned int h) {
    day = d;
    month = m;
    year = y;
    if(h < 0 || h > 23)
        throw invalid_argument("Bad Request");
    time = h;
}

Weekday Date::setWeekday(unsigned d, unsigned int m, unsigned int y) {
    int days_from_base_date = (y - BASE_YEAR) * YEAR + (m - BASE_MONTH) * MONTH + (d - BASE_DAY);
    return static_cast<Weekday>(static_cast<int>(Weekday::Friday) + (days_from_base_date % 7));
}

Weekday Date::strToWeekday(string str) {
    if(str == "Saturday")
        return Weekday::Saturday;
    if(str == "Sunday")
        return Weekday::Sunday;
    if(str == "Monday")
        return Weekday::Monday;
    if(str == "Tuesday")
        return Weekday::Tuesday;
    if(str == "Wednesday")
        return Weekday::Wednesday;
    if(str == "Thursday")
        return Weekday::Thursday;
    if(str == "Friday")
        return Weekday::Friday;
    else
        throw invalid_argument("Bad Request");
}