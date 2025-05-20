#ifndef USER_HPP
#define USER_HPP

#include "Manual.hpp"
#include "Task.hpp"

class User {
private:
    string name;
    string password;
    vector<shared_ptr<Task>> tasks;
public:
};

#endif