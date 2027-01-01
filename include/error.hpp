#ifndef ERROR_HPP
#define ERROR_HPP

#include "manual.hpp"

class UserAlreadyLoggedIn : public runtime_error {
private:
    string description;
public:
    UserAlreadyLoggedIn(string description_) : runtime_error(description_) {}
};

class InvalidHTTPRequest : public runtime_error {
private:
    string description;
public:
    InvalidHTTPRequest(string description_) : runtime_error(description_) {}
};

class ThereIsNoLoggedInUser : public runtime_error {
private:
    string description;
public:
    ThereIsNoLoggedInUser(string description_) : runtime_error(description_) {};
};

class ThereIsNoInvitation : public runtime_error {
private:
    string description;
public:
    ThereIsNoInvitation(string description_) : runtime_error(description_) {};
};

class UserAlreadyExists : public runtime_error {
private:
    string description;
public:
    UserAlreadyExists(string description_) : runtime_error(description_) {};
};

class InvalidPassword : public runtime_error {
private:
    string description;
public:
    InvalidPassword(string description_) : runtime_error(description_) {};
};

class UsernameNotFound : public runtime_error {
private:
    string description;
public:
    UsernameNotFound(string description_) : runtime_error(description_) {};
};

class InvalidDate : public runtime_error {
private:
    string description;
public:
    InvalidDate(string description_) : runtime_error(description_) {};
};

class InvalidTime : public runtime_error {
private:
    string description;
public:
    InvalidTime(string description_) : runtime_error(description_) {};
};

class TaskNotFound : public runtime_error {
private:
    string description;
public:
    TaskNotFound(string description_) : runtime_error(description_) {};
};

class JoinEventNotFound : public runtime_error {
private:
    string description;
public:
    JoinEventNotFound(string description_) : runtime_error(description_) {};
};

class EndpointNotFound : public runtime_error {
private:
    string description;
public:
    EndpointNotFound(string description_) : runtime_error(description_) {};
};

class HolidayFound : public runtime_error {
private:
    string description;
public:
    HolidayFound(string description_) : runtime_error(description_) {};
};

class OverlapFound : public runtime_error {
private:
    string description;
public:
    OverlapFound(string description_) : runtime_error(description_) {};
};

class InvalidQueryStringDelimiter : public runtime_error {
private:
    string description;
public:
    InvalidQueryStringDelimiter(string description_) : runtime_error(description_) {};
};

class InvalidArgumentCount : public runtime_error {
private:
    string description;
public:
    InvalidArgumentCount(string description_) : runtime_error(description_) {};
};

class NotEnoughArgument : public runtime_error {
private:
    string description;
public:
    NotEnoughArgument(string description_) : runtime_error(description_) {};
};

class ThereIsNoGuestToCreateJoinEvent : public runtime_error {
private:
    string description;
public:
    ThereIsNoGuestToCreateJoinEvent(string description_) : runtime_error(description_) {};
};

class ThereIsNoActivityToReport : public runtime_error {
private:
    string description;
public:
    ThereIsNoActivityToReport(string description_) : runtime_error(description_) {};
};

#endif