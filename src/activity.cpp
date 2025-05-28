#include "activity.hpp"

Activity::Activity(string title_, Date start_date_, Time h, string description_) : start_date(start_date_), hour(h) {
    title = title_;
    description = description_;
}

Activity::Activity(string title_, Date start_date_, Time h) : start_date(start_date_), hour(h) {
    title = title_;
}