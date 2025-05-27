#ifndef ERRORS_HPP
#define ERRORS_HPP

#include "manual.hpp"
#include "error.hpp"

const string LOGGED_IN_ERROR = "UserAlreadyLoggedIn";
const string PERMISSION_DENIED_ERROR = "Permission Denied";
const string BAD_REQUEST_ERROR = "Bad Request";
const string NOT_FOUND_ERROR = "Not Found";
const string EMPTY_ERROR = "Empty";
const string OVERLAP_ERROR = "Overlap";
const string HOLIDAY_ERROR = "Holiday Found";
const string OK = "OK";

const string USER_ALREADY_LOGGED_IN_CLASS = "UserAlreadyLoggedIn";

class UserAlreadyLoggedIn : public runtime_error {
private:
    string description;
    string type;
public:
    UserAlreadyLoggedIn(string description_) : runtime_error(description_) {type = USER_ALREADY_LOGGED_IN_CLASS;}
    string type() {return type;}
};

#endif