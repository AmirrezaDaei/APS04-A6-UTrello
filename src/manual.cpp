#include "manual.hpp"

Weekday strToWeekday(string str) {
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