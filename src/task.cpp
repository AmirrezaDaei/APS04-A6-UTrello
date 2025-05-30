#include "task.hpp"

Task::Task(string title_, Date start_date_, Time h, unsigned int id_, string description_)
    : Activity(title_, start_date_, id_, description_), hour(h) {
    activity_type = ActType::TASK;
}