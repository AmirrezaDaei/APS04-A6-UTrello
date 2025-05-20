#ifndef UTRELLO_HPP
#define UTRELLO_HPP

#include "Manual.hpp"
#include "Date.hpp"
#include "User.hpp"

class System {
private:
    vector<shared_ptr<Date>> holidays;
    shared_ptr<User> logged_in_user;
public:
    System();
    void run();
};

#endif