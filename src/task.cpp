#include "task.hpp"

Task::Task(string title_, Date start_date_, Time h, unsigned int id_, string description_)
    : Activity(title_, start_date_, id_, description_), time(h) {
    activity_type = ActType::TASK;
}

void Task::print(Date date) {
    cout << "task \"" << title << "\" on " << date.formattedDate() << " at " << time.hour << ":";
    if(description.size() != 0)
        cout << " \"" << description << "\"";
    cout << endl;
}