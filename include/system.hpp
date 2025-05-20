#ifndef UTRELLO_HPP
#define UTRELLO_HPP

#include "manual.hpp"
#include "date.hpp"
#include "user.hpp"

class System {
private:
    vector<Date> holidays;
    shared_ptr<User> logged_in_user;
public:
    System(string address);
    void run();
};

#endif