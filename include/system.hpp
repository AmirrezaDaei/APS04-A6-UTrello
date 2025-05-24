#ifndef UTRELLO_HPP
#define UTRELLO_HPP

#include "manual.hpp"
#include "date.hpp"
#include "user.hpp"

class System {
private:
    vector<Date> holidays;
    vector<shared_ptr<User>> users;
    shared_ptr<User> logged_in_user;
    void handlePost(istringstream& iss);
    bool doesUserExists(string username);
    bool isAnyUserLoggedIn();
public:
    System(string address);
    void run();
};

#endif