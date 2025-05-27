#ifndef USER_HPP
#define USER_HPP

#include "manual.hpp"
#include "activity.hpp"

class User {
private:
    string name;
    string password;
    vector<shared_ptr<Activity>> activies;
public:
    User(string name, string password);
    string getName() {return name;}
    bool isPasswordOk(string password);
};

#endif