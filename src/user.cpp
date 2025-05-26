#include "user.hpp"

User::User(string name_, string password_) {
    name = name_;
    password = password_;
}

bool User::isPasswordOk(string password_) {
    if(password == password_)
        return true;
    return false;
}