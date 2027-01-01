#include "activity.hpp"

Activity::Activity(string title_, Date start_date_, unsigned int id_, string description_) : start_date(start_date_) {
    title = title_;
    description = description_;
    id = id_;
}

unsigned int Activity::priority() {
    if(activity_type == ActType::PERIODIC_EVENT)
        return 1;
    if(activity_type == ActType::NORMAL_EVENT)
        return 2;
    if(activity_type == ActType::JOIN_EVENT)
        return 3;
    if(activity_type == ActType::TASK)
        return 4;
    else
        throw invalid_argument(BAD_REQUEST_ERROR);
}