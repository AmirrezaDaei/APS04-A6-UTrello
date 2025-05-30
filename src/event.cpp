#include "event.hpp"

Event::Event(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_) 
    : Activity(title_, start_date_, id_, description_), start_time(h), end_time(h + duration_) {}

NormalEvent::NormalEvent(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_)
    : Event(title_, start_date_, h, duration_, id_, description_) {
    type = ActType::NORMAL_EVENT;
}