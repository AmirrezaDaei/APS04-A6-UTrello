#include "activity.hpp"

Activity::Activity(string title_, Date start_date_, Time h, unsigned int id_, string description_ = "") : start_date(start_date_), hour(h) {
    title = title_;
    description = description_;
    id = id_;
}