#ifndef USER_HPP
#define USER_HPP

#include "manual.hpp"
#include "task.hpp"

class User {
private:
    string name;
    string password;
    vector<shared_ptr<Task>> tasks;
public:
    string getName() {return name;}
    bool isPasswordOk(string password);
};

#endif