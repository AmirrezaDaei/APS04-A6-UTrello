#ifndef USER_HPP
#define USER_HPP

#include "manual.hpp"
#include "activity.hpp"

class User {
private:
    unsigned int id;
    string name;
    string password;
    vector<shared_ptr<Activity>> activies;

    static unsigned int unique_id;
    static unsigned int setNextId() {return unique_id++;}
public:
    User(string name, string password);
    string getName() {return name;}
    bool isPasswordOk(string password);
    void addActivity(shared_ptr<Activity> activity);
};

#endif