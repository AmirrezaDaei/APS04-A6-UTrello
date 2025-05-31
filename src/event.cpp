#include "event.hpp"

Event::Event(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_) 
    : Activity(title_, start_date_, id_, description_), start_time(h), end_time(h + duration_) {}

NormalEvent::NormalEvent(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_)
    : Event(title_, start_date_, h, duration_, id_, description_) {
    activity_type = ActType::NORMAL_EVENT;
}

PeriodicEvent::PeriodicEvent(string title_, Date start_date_, vector<Date> dates_, Time h, unsigned int duration_, unsigned int id_, string description_)
    : Event(title_, start_date_, h, duration_, id_, description_) {
    activity_type = ActType::PERIODIC_EVENT;
    period_type = PeriodType::DAILY;
    dates = dates_;
}
