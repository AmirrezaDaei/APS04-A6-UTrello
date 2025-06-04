#include "event.hpp"

unsigned int JoinEvent::join_event_id = 1;

Event::Event(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_) 
    : Activity(title_, start_date_, id_, description_), start_time(h), end_time(h + duration_) {}

NormalEvent::NormalEvent(string title_, Date start_date_, Time h, unsigned int duration_, unsigned int id_, string description_)
    : Event(title_, start_date_, h, duration_, id_, description_) {
    activity_type = ActType::NORMAL_EVENT;
}

PeriodicEvent::PeriodicEvent(string title_, Date start_date_, vector<Date> dates_, Time h, unsigned int duration_, PeriodType period_type_, unsigned int id_, string description_)
    : Event(title_, start_date_, h, duration_, id_, description_) {
    activity_type = ActType::PERIODIC_EVENT;
    period_type = period_type_;
    dates = dates_;
}

JoinEvent::JoinEvent(string title_, Date start_date_, Time start_time_, Time end_time_, string host_, string description_) 
    : Event(title_, start_date_, start_time_, end_time_.hour - start_time_.hour, join_event_id++, description_), host(host_) {
    activity_type = ActType::JOIN_EVENT;
}

void NormalEvent::print(Date date) {
    cout << "event \"" << title << "\" on " << date.formattedDate() << " from " << start_time.hour << " for " << end_time.hour - start_time.hour << " hours:";
    if(description.size() != 0)
        cout << " \"" << description << "\"";
    cout << endl;
}

void PeriodicEvent::print(Date date) {
    cout << "periodic_event \"" << title << "\" on " << date.formattedDate() << " from " << start_time.hour << " for " << end_time.hour - start_time.hour << " hours " << periodTypeToStr(period_type) << ":";
    if(description.size() != 0)
        cout << " \"" << description << "\"";
    cout << endl;
}

void JoinEvent::print(Date date) {
    cout << "join_event \"" << title << "\" on " << date.formattedDate() << " from " << start_time.hour << " to " << end_time.hour << " hosted by \"" << host << "\":";
    if(description.size() != 0)
        cout << " \"" << description << "\"";
    cout << endl;
}