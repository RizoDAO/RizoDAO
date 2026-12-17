#![no_std]

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, panic_with_error, symbol_short,
    Address, Env, Vec,
};

const TOKENS_PER_UNIT: i128 = 10;
const SECONDS_30_DAYS: u64 = 2_592_000;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum LoyaltyError {
    InvalidAmount = 1,
    InsufficientBalance = 2,
}

#[contracttype]
pub enum DataKey {
    Balance(Address),
    Purchases(Address),
}

#[contract]
pub struct RizoLoyalty;

#[contractimpl]
impl RizoLoyalty {
    /// Add loyalty tokens to a user. The user must authorize the operation.
    pub fn add_tokens(env: Env, user: Address, amount: i128) {
        user.require_auth();
        let key = DataKey::Balance(user.clone());
        let balance: i128 = env.storage().persistent().get(&key).unwrap_or(0);
        env.storage().persistent().set(&key, &(balance + amount));
        env.events().publish((symbol_short!("tok_add"), user), amount);
    }

    /// Return the current token balance for a user.
    pub fn get_balance(env: Env, user: Address) -> i128 {
        env.storage().persistent().get(&DataKey::Balance(user)).unwrap_or(0)
    }

    /// Transfer tokens from one account to another; the source account must authorize.
    /// Emits tok_xfer with from and to as topics and amount as data.
    pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
        from.require_auth();
        if amount <= 0 {
            panic_with_error!(&env, LoyaltyError::InvalidAmount);
        }

        let from_key = DataKey::Balance(from.clone());
        let from_balance: i128 = env.storage().persistent().get(&from_key).unwrap_or(0);
        if from_balance < amount {
            panic_with_error!(&env, LoyaltyError::InsufficientBalance);
        }

        // A self-transfer is valid but must not change the balance.
        if from == to {
            env.events().publish((symbol_short!("tok_xfer"), from, to), amount);
            return;
        }

        let to_key = DataKey::Balance(to.clone());
        let to_balance: i128 = env.storage().persistent().get(&to_key).unwrap_or(0);
        let new_to_balance = to_balance
            .checked_add(amount)
            .unwrap_or_else(|| panic_with_error!(&env, LoyaltyError::InvalidAmount));

        env.storage().persistent().set(&from_key, &(from_balance - amount));
        env.storage().persistent().set(&to_key, &new_to_balance);
        env.events().publish((symbol_short!("tok_xfer"), from, to), amount);
    }

    /// Burn tokens held by a user. Until issue #62 adds admin authorization,
    /// the token owner authorizes their own burn. Emits tok_burn.
    pub fn burn(env: Env, user: Address, amount: i128) {
        user.require_auth();
        if amount <= 0 {
            panic_with_error!(&env, LoyaltyError::InvalidAmount);
        }

        let key = DataKey::Balance(user.clone());
        let balance: i128 = env.storage().persistent().get(&key).unwrap_or(0);
        if balance < amount {
            panic_with_error!(&env, LoyaltyError::InsufficientBalance);
        }

        env.storage().persistent().set(&key, &(balance - amount));
        env.events().publish((symbol_short!("tok_burn"), user), amount);
    }

    /// Register a purchase and grant one token per ten units.
    pub fn register_purchase(env: Env, user: Address, amount: i128) {
        user.require_auth();
        let now = env.ledger().timestamp();
        let purchases_key = DataKey::Purchases(user.clone());
        let mut purchases: Vec<u64> = env.storage().persistent().get(&purchases_key)
            .unwrap_or_else(|| Vec::new(&env));
        purchases.push_back(now);

        let cutoff = now.saturating_sub(SECONDS_30_DAYS);
        let mut recent: Vec<u64> = Vec::new(&env);
        for ts in purchases.iter() {
            if ts >= cutoff {
                recent.push_back(ts);
            }
        }
        env.storage().persistent().set(&purchases_key, &recent);

        let tokens_earned = amount / TOKENS_PER_UNIT;
        if tokens_earned > 0 {
            let balance_key = DataKey::Balance(user.clone());
            let balance: i128 = env.storage().persistent().get(&balance_key).unwrap_or(0);
            env.storage().persistent().set(&balance_key, &(balance + tokens_earned));
        }
        env.events().publish((symbol_short!("purchase"), user), (amount, tokens_earned));
    }

    /// Return the discount percentage for a user's balance.
    pub fn check_discount(env: Env, user: Address) -> u32 {
        let balance: i128 = env.storage().persistent().get(&DataKey::Balance(user)).unwrap_or(0);
        if balance >= 1000 { 15 } else if balance >= 500 { 10 } else { 0 }
    }

    /// Expire all tokens when the user has fewer than two purchases in the last 30 days.
    /// Existing expiry behavior is intentionally unchanged.
    pub fn expire_tokens(env: Env, user: Address) {
        let count = Self::get_purchase_count(env.clone(), user.clone());
        if count < 2 {
            env.storage().persistent().set(&DataKey::Balance(user.clone()), &0_i128);
            env.events().publish((symbol_short!("tok_exp"), user), ());
        }
    }

    /// Return the number of purchases in the last 30 days.
    pub fn get_purchase_count(env: Env, user: Address) -> u32 {
        let now = env.ledger().timestamp();
        let cutoff = now.saturating_sub(SECONDS_30_DAYS);
        let purchases: Vec<u64> = env.storage().persistent().get(&DataKey::Purchases(user))
            .unwrap_or_else(|| Vec::new(&env));
        let mut count: u32 = 0;
        for ts in purchases.iter() {
            if ts >= cutoff { count += 1; }
        }
        count
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::{testutils::Address as _, Env};

    #[test]
    fn test_add_and_get_balance() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let user = Address::generate(&env);
        assert_eq!(client.get_balance(&user), 0);
        client.add_tokens(&user, &500);
        assert_eq!(client.get_balance(&user), 500);
        client.add_tokens(&user, &300);
        assert_eq!(client.get_balance(&user), 800);
    }

    #[test]
    fn test_transfer_moves_balance() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let from = Address::generate(&env);
        let to = Address::generate(&env);
        client.add_tokens(&from, &500);
        client.transfer(&from, &to, &200);
        assert_eq!(client.get_balance(&from), 300);
        assert_eq!(client.get_balance(&to), 200);
    }

    #[test]
    fn test_self_transfer_preserves_balance() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let user = Address::generate(&env);
        client.add_tokens(&user, &500);
        client.transfer(&user, &user, &200);
        assert_eq!(client.get_balance(&user), 500);
    }

    #[test]
    #[should_panic]
    fn test_transfer_rejects_insufficient_balance() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let from = Address::generate(&env);
        let to = Address::generate(&env);
        client.transfer(&from, &to, &1);
    }

    #[test]
    fn test_burn_reduces_balance() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let user = Address::generate(&env);
        client.add_tokens(&user, &500);
        client.burn(&user, &125);
        assert_eq!(client.get_balance(&user), 375);
    }

    #[test]
    #[should_panic]
    fn test_transfer_requires_source_auth() {
        let env = Env::default();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let from = Address::generate(&env);
        let to = Address::generate(&env);
        client.transfer(&from, &to, &1);
    }

    #[test]
    #[should_panic]
    fn test_burn_requires_user_auth() {
        let env = Env::default();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let user = Address::generate(&env);
        client.burn(&user, &1);
    }

    #[test]
    fn test_check_discount() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let user = Address::generate(&env);
        assert_eq!(client.check_discount(&user), 0);
        client.add_tokens(&user, &500);
        assert_eq!(client.check_discount(&user), 10);
        client.add_tokens(&user, &500);
        assert_eq!(client.check_discount(&user), 15);
    }

    #[test]
    fn test_register_purchase_grants_tokens() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let user = Address::generate(&env);
        client.register_purchase(&user, &990);
        assert_eq!(client.get_balance(&user), 99);
        assert_eq!(client.get_purchase_count(&user), 1);
    }

    #[test]
    fn test_expire_tokens_with_less_than_2_purchases() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let user = Address::generate(&env);
        client.add_tokens(&user, &500);
        client.register_purchase(&user, &50);
        client.expire_tokens(&user);
        assert_eq!(client.get_balance(&user), 0);
    }

    #[test]
    fn test_no_expire_with_2_purchases() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register_contract(None, RizoLoyalty);
        let client = RizoLoyaltyClient::new(&env, &id);
        let user = Address::generate(&env);
        client.add_tokens(&user, &500);
        client.register_purchase(&user, &100);
        client.register_purchase(&user, &100);
        client.expire_tokens(&user);
        assert_eq!(client.get_balance(&user), 520);
    }
}
