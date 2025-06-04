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

ActType strToActType(string str) {
    if(str == ActTypeName::TASK)
        return ActType::TASK;
    if(str == ActTypeName::NORMAL_EVENT)
        return ActType::NORMAL_EVENT;
    if(str == ActTypeName::PERIODIC_EVENT)
        return ActType::PERIODIC_EVENT;
    if(str == ActTypeName::JOIN_EVENT)
        return ActType::JOIN_EVENT;
    else
        throw runtime_error(BAD_REQUEST_ERROR);
}

string periodTypeToStr(PeriodType type) {
    if(type == PeriodType::DAILY)
        return PeriodTypeName::DAILY;
    if(type == PeriodType::WEEKLY)
        return PeriodTypeName::WEEKLY;
    if(type == PeriodType::MONTHLY)
        return PeriodTypeName::MONTHLY;
    else
        throw runtime_error(BAD_REQUEST_ERROR);
}
