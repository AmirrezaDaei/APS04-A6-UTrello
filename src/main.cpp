#include "manual.hpp"
#include "system.hpp"

int main(int argc, char* argv[]) {
    unique_ptr<System> system = make_unique<System>(argv[1]);
    return 0;
}
