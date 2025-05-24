#include "user.hpp"

bool User::isPasswordOk(string password_) {
    if(password == password_)
        return true;
    return false;
}