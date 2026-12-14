---
id: proceso-de-cox-ingersoll-ross
titulo: Proceso de Cox-Ingersoll-Ross
titulo_en: Cox-Ingersoll-Ross process
alias:
  - proceso CIR
  - difusión de raíz cuadrada
  - modelo CIR de tasas de interés
modulo: 10
submodulo: '10.7'
orden: 15
nivel: avanzado
prerrequisitos:
  - proceso-de-ornstein-uhlenbeck
  - distribucion-gamma
etiquetas:
  - reversión a la media
  - tasas de interés
  - ecuaciones diferenciales estocásticas
  - condición de Feller
resumen: >
  Proceso dX = κ(θ - X)dt + σ√X dW que regresa a su media y nunca es negativo, porque el ruido se apaga cerca
  de cero. Si 2κθ ≥ σ² no toca el cero; su ley estacionaria es gamma.
formula: 'dX_t = \kappa(\theta - X_t)\, dt + \sigma\sqrt{X_t}\, dW_t, \qquad 2\kappa\theta \ge \sigma^2 \ \Rightarrow\ X_t > 0'
visualizacion:
  componente: SDELab
  parametros:
    modo: cir
    kappa: 1
    theta: 0.05
    sigma: 0.2
    inicial: 0.03
    horizonte: 10
    trayectorias: 500
referencias:
  - clave: karlin-taylor
  - clave: tsay
publicado: true
---

## Intuición

Las tasas de interés, las intensidades de incumplimiento y las varianzas de los mercados regresan a un nivel típico y no pueden ser negativas. El proceso de Ornstein-Uhlenbeck captura la reversión a la media, pero su ruido es constante y puede llevarlo por debajo de cero. El proceso de Cox-Ingersoll-Ross cambia el ruido: lo hace proporcional a la raíz del nivel. Cuando el proceso se acerca a cero, el ruido se debilita y la deriva, que apunta hacia arriba, lo rescata.

Si la deriva hacia la media es suficientemente fuerte frente al ruido, condición que se escribe $2\kappa\theta \ge \sigma^2$ y se llama condición de Feller, el proceso nunca toca el cero. Si no se cumple, puede tocarlo, pero rebota de inmediato.

La simulación exige cuidado: el esquema de Euler ignora que el ruido se apaga y, con un paso finito, puede saltar a valores negativos, donde la raíz cuadrada ya no está definida. Por eso conviene usar la transición exacta, que es una ji cuadrada no central.

## Definición

:::definicion[Proceso de Cox-Ingersoll-Ross]
Con $\kappa > 0$, $\theta > 0$, $\sigma > 0$ y $X_0 = x_0 > 0$, es la solución de
$$
dX_t = \kappa(\theta - X_t)\, dt + \sigma\sqrt{X_t}\, dW_t.
$$
:::

Su media es $\mathbb{E}[X_t] = \theta + (x_0 - \theta)e^{-\kappa t}$ y su varianza
$$
\operatorname{Var}(X_t) = \frac{x_0 \sigma^2}{\kappa}\big(e^{-\kappa t} - e^{-2\kappa t}\big) + \frac{\theta\sigma^2}{2\kappa}\big(1 - e^{-\kappa t}\big)^2.
$$
La ley estacionaria es gamma con forma $2\kappa\theta/\sigma^2$ y tasa $2\kappa/\sigma^2$, con media $\theta$ y varianza $\theta\sigma^2/(2\kappa)$. La transición exacta es $X_{t+\Delta} = c\, Y$ con $Y$ ji cuadrada no central de $4\kappa\theta/\sigma^2$ grados de libertad y $c = \sigma^2(1 - e^{-\kappa\Delta})/(4\kappa)$.

:::nota[Qué significa cada símbolo]
- $X_t$: nivel del proceso, por ejemplo una tasa de interés.
- $\kappa$: velocidad de reversión.
- $\theta$: nivel de largo plazo.
- $\sigma$: volatilidad; el ruido es $\sigma\sqrt{X_t}$.
- $x_0$: valor inicial.
- $2\kappa\theta \ge \sigma^2$: condición de Feller.
- $Y$: variable ji cuadrada no central; $c$: factor de escala de la transición; $\Delta$: paso de tiempo.
:::

## Cómo usar la visualización

El panel izquierdo muestra trayectorias simuladas con la transición exacta, que nunca bajan de cero. El derecho muestra trayectorias del esquema de Euler sin corrección, movidas por su propio ruido, y el panel de valores cuenta cuántas ya tomaron valores negativos. Abajo, el histograma de los valores exactos en el tiempo actual se acerca a la densidad gamma estacionaria. El panel indica si se cumple la condición de Feller y compara la media exacta con la simulada.

Se controlan la velocidad de reversión, el nivel de largo plazo y la volatilidad.

Experimentos sugeridos:

- Con $\kappa = 1$, $\theta = 0.05$ y $\sigma = 0.2$, verifica que la condición se cumple y que las trayectorias exactas no tocan el cero, aunque unas cuantas de Euler lo cruzan por el paso finito.
- Sube $\sigma$ a 0.5 y observa que la condición falla y muchas trayectorias de Euler cruzan el cero.
- Observa que el histograma final tiene la forma asimétrica de la gamma, con cola a la derecha.

## Ejemplo

Una tasa de interés sigue $dr_t = 0.8(0.04 - r_t)\, dt + 0.1\sqrt{r_t}\, dW_t$ con $r_0 = 0.02$, es decir, 2 % anual, y $t$ en años.

1. Condición de Feller: $2 \cdot 0.8 \cdot 0.04 = 0.064 \ge 0.01$; se cumple y la tasa nunca llega a cero.
2. Media en $t = 1$: $0.04 + (0.02 - 0.04)e^{-0.8} = 0.031$.
3. Ley estacionaria: gamma con forma $0.064/0.01 = 6.4$ y tasa $1.6/0.01 = 160$; media $6.4/160 = 0.04$.
4. Desviación estacionaria: $\sqrt{0.04 \cdot 0.01/1.6} = 0.0158$, es decir, 1.6 puntos porcentuales.
5. Comparado con un Ornstein-Uhlenbeck de la misma media y varianza, el CIR tiene cola derecha más larga y ninguna probabilidad de tasas negativas.

:::figura[El ejemplo de la tasa de interés con κ = 0.8, θ = 0.04 y σ = 0.1 desde 2 %: la condición de Feller se cumple, las trayectorias exactas no tocan el cero y el histograma se acerca a la gamma con media 0.04.]{componente="SDELab"}
```yaml
modo: cir
kappa: 0.8
theta: 0.04
sigma: 0.1
inicial: 0.02
horizonte: 10
trayectorias: 500
```
:::

## Propiedades

- **No negatividad.** $X_t \ge 0$ siempre; con la condición de Feller, $X_t > 0$.
- **Ley estacionaria gamma.** Forma $2\kappa\theta/\sigma^2$ y tasa $2\kappa/\sigma^2$.
- **Transición exacta.** Ji cuadrada no central escalada, que permite simular sin error de discretización.
- **Precios de bonos explícitos.** En el modelo de tasas, el precio de un bono cupón cero es exponencial-afín en la tasa actual.
- **Varianza del modelo de Heston.** La varianza instantánea del modelo de volatilidad estocástica de Heston sigue un proceso CIR.

:::figura[Propiedad de ley estacionaria: con reversión rápida κ = 3, el histograma converge pronto a la gamma estacionaria con media θ = 0.1.]{componente="SDELab"}
```yaml
modo: cir
kappa: 3
theta: 0.1
sigma: 0.3
inicial: 0.02
horizonte: 5
trayectorias: 500
```
:::

## Errores comunes

- **Simular con Euler sin corrección.** El esquema puede producir valores negativos, sobre todo si la condición de Feller no se cumple; hay que usar la transición exacta o esquemas con truncamiento.
- **Confundir la condición de Feller con la positividad.** Sin la condición el proceso sigue siendo no negativo, pero puede tocar el cero.
- **Usar la varianza estacionaria de Ornstein-Uhlenbeck.** Aquí es $\theta\sigma^2/(2\kappa)$: depende del nivel $\theta$ porque el ruido escala con $\sqrt{X}$.

:::figura[Error común: Euler sin corrección cuando falla la condición de Feller. Con κ = 0.5, θ = 0.02 y σ = 0.3, muchas trayectorias de Euler cruzan el cero, mientras las exactas solo lo rozan.]{componente="SDELab"}
```yaml
modo: cir
kappa: 0.5
theta: 0.02
sigma: 0.3
inicial: 0.02
horizonte: 10
trayectorias: 500
```
:::

## Conexiones

Modifica el [[proceso-de-ornstein-uhlenbeck]] con un ruido de raíz cuadrada, y su ley estacionaria es la [[distribucion-gamma]]. Es una de las [[ecuaciones-diferenciales-estocasticas]] que muestran los límites del [[metodo-de-euler-maruyama]], y su densidad cumple la [[ecuacion-de-fokker-planck]].

## Formulario

:::formula[Ecuación]
$$
dX_t = \kappa(\theta - X_t)\, dt + \sigma\sqrt{X_t}\, dW_t
$$

- $\kappa$: reversión; $\theta$: nivel de largo plazo; $\sigma$: volatilidad.
:::

:::formula[Condición de Feller]
$$
2\kappa\theta \ge \sigma^2
$$

- Si se cumple, el proceso no toca el cero.
:::

:::formula[Media y varianza]
$$
\mathbb{E}[X_t] = \theta + (x_0 - \theta)e^{-\kappa t}, \qquad \operatorname{Var}(X_t) = \frac{x_0\sigma^2}{\kappa}\big(e^{-\kappa t} - e^{-2\kappa t}\big) + \frac{\theta\sigma^2}{2\kappa}\big(1 - e^{-\kappa t}\big)^2
$$

- $x_0$: valor inicial; $t$: tiempo.
:::

:::formula[Ley estacionaria]
$$
X_\infty \sim \operatorname{Gamma}\Big(\frac{2\kappa\theta}{\sigma^2}, \frac{2\kappa}{\sigma^2}\Big), \qquad \mathbb{E}[X_\infty] = \theta, \qquad \operatorname{Var}(X_\infty) = \frac{\theta\sigma^2}{2\kappa}
$$

- Gamma con forma $2\kappa\theta/\sigma^2$ y tasa $2\kappa/\sigma^2$.
:::

:::formula[Transición exacta]
$$
X_{t+\Delta} = c\, Y, \qquad c = \frac{\sigma^2(1 - e^{-\kappa\Delta})}{4\kappa}, \qquad Y \sim \chi^2_d(\lambda), \quad d = \frac{4\kappa\theta}{\sigma^2}, \quad \lambda = \frac{X_t e^{-\kappa\Delta}}{c}
$$

- $\chi^2_d(\lambda)$: ji cuadrada no central con $d$ grados de libertad y no centralidad $\lambda$.
- $\Delta$: paso de tiempo.
:::
