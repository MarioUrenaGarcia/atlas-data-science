---
id: lema-de-ito
titulo: Lema de Itô
titulo_en: Itô's lemma
alias:
  - fórmula de Itô
  - regla de la cadena estocástica
modulo: 10
submodulo: '10.7'
orden: 10
nivel: avanzado
prerrequisitos:
  - integral-de-ito
etiquetas:
  - cálculo estocástico
  - regla de la cadena
  - movimiento browniano
  - fórmula de Itô
resumen: >
  Regla de la cadena del cálculo estocástico: el cambio de f(t, X_t) incluye, además de los términos
  ordinarios, la mitad de la segunda derivada por la variación cuadrática.
formula: 'df(t, X_t) = f_t\, dt + f_x\, dX_t + \tfrac{1}{2} f_{xx}\, (dX_t)^2, \qquad (dW_t)^2 = dt'
visualizacion:
  componente: ItoLemma
  parametros:
    modo: lema
    funcion: cuadrado
    nivelMaximo: 10
referencias:
  - clave: oksendal
  - clave: durrett
publicado: true
---

## Intuición

En el cálculo ordinario, si $x$ cambia poco, $f(x)$ cambia aproximadamente $f'(x)\,\Delta x$; el término $\tfrac{1}{2} f''(x) (\Delta x)^2$ de la serie de Taylor es mucho más pequeño y desaparece en el límite. Con el movimiento browniano eso ya no ocurre. En un intervalo de duración $\Delta t$, el incremento $\Delta W$ es del orden de $\sqrt{\Delta t}$, y su cuadrado es del orden de $\Delta t$: del mismo tamaño que los términos que sí se conservan.

Por eso, al reconstruir $f(W_t)$ sumando solo $f'(W)\,\Delta W$, la suma se desvía de la verdad, y la desviación no se corrige refinando la partición. Lo que falta es la suma de $\tfrac{1}{2} f''(W) (\Delta W)^2$, que por la variación cuadrática se comporta como $\tfrac{1}{2}\int f''(W_t)\, dt$. Ese es el término de Itô.

Para $f(x) = x^2$, la regla ordinaria diría $d(W_t^2) = 2 W_t\, dW_t$, cuya integral tiene media cero; pero $\mathbb{E}[W_t^2] = t$ crece. El término de Itô, $dt$, es justamente ese crecimiento.

## Definición

:::teorema[Lema de Itô]
Sea $X_t$ un proceso de Itô, $dX_t = a_t\, dt + b_t\, dW_t$, y sea $f(t, x)$ una función con $f_t$, $f_x$ y $f_{xx}$ continuas. Entonces
$$
df(t, X_t) = \Big(f_t + a_t f_x + \tfrac{1}{2} b_t^2 f_{xx}\Big)\, dt + b_t f_x\, dW_t,
$$
donde las derivadas se evalúan en $(t, X_t)$. En particular, para el movimiento browniano,
$$
df(W_t) = f'(W_t)\, dW_t + \tfrac{1}{2} f''(W_t)\, dt.
$$
:::

La regla práctica es desarrollar por Taylor hasta segundo orden y usar la tabla $(dW_t)^2 = dt$, $dW_t\, dt = 0$, $(dt)^2 = 0$.

:::nota[Qué significa cada símbolo]
- $X_t$: proceso de Itô con deriva $a_t$ y difusión $b_t$.
- $f(t, x)$: función que se aplica al proceso.
- $f_t$, $f_x$, $f_{xx}$: derivada respecto a $t$, primera y segunda derivadas respecto a $x$.
- $dW_t$: incremento del movimiento browniano; $dt$: incremento del tiempo.
- $\tfrac{1}{2} b_t^2 f_{xx}\, dt$: término de Itô, ausente en el cálculo ordinario.
- $f'$, $f''$: derivadas de una función de una variable.
:::

## Cómo usar la visualización

Sobre una trayectoria browniana fija se reconstruye $f(W_t)$ de dos maneras, en rejillas que se refinan en cada paso: sumando solo la regla de la cadena ordinaria $f'(W)\,\Delta W$, en línea discontinua, y sumando además el término de Itô $\tfrac{1}{2} f''(W)\,\Delta t$, en línea continua. La curva real $f(W_t)$ va en negro. El panel derecho muestra lo que le falta a la regla ordinaria junto al término de Itô acumulado. La gráfica inferior traza los errores finales contra el número de intervalos.

El selector elige la función: $x^2$, $x^3$, $e^x$, $\operatorname{sen} x$ o el browniano geométrico.

Experimentos sugeridos:

- Con $x^2$, verifica que el término de Itô acumulado es exactamente $t$ y que la regla ordinaria se queda corta por esa cantidad.
- Con $\operatorname{sen} x$, observa que el término de Itô es negativo cuando $\operatorname{sen} W$ es positivo.
- Observa en la gráfica inferior que el error de la regla ordinaria no baja al refinar, mientras el de Itô sí.

## Ejemplo

Se aplica el lema a $f(x) = x^2$ y a $f(x) = e^x$.

1. Con $f(x) = x^2$: $f' = 2x$, $f'' = 2$. Entonces $d(W_t^2) = 2 W_t\, dW_t + dt$.
2. Integrando de 0 a $T$: $W_T^2 = 2\int_0^T W_t\, dW_t + T$, de donde $\int_0^T W_t\, dW_t = \tfrac{1}{2}(W_T^2 - T)$.
3. Tomando esperanza: $\mathbb{E}[W_T^2] = 0 + T$, como debe ser.
4. Con $f(x) = e^x$: $d(e^{W_t}) = e^{W_t}\, dW_t + \tfrac{1}{2} e^{W_t}\, dt$, así que $\mathbb{E}[e^{W_t}]$ cumple $m'(t) = \tfrac{1}{2} m(t)$ y vale $e^{t/2}$.
5. Con $T = 1$ y $W_1 = 0.8$: $e^{0.8} = 2.226$; la parte de Itô del cambio es la mitad de $\int_0^1 e^{W_t}\, dt$, una cantidad positiva que la regla ordinaria omite.

:::figura[El ejemplo de f(x) = x²: el término de Itô acumulado crece como t y llena exactamente lo que le falta a la regla de la cadena ordinaria.]{componente="ItoLemma"}
```yaml
modo: lema
funcion: cuadrado
nivelMaximo: 10
semilla: 5
```
:::

## Propiedades

- **Procesos de Itô son cerrados bajo funciones suaves.** Si $X$ es proceso de Itô, $f(t, X_t)$ también lo es.
- **Solución del browniano geométrico.** Con $f(t, x) = \log x$ y $dS = \mu S\, dt + \sigma S\, dW$: $d\log S_t = (\mu - \sigma^2/2)\, dt + \sigma\, dW_t$.
- **Martingalas exponenciales.** $\exp(\theta W_t - \theta^2 t/2)$ es martingala porque su término en $dt$ se cancela.
- **Fórmula del producto.** $d(X_t Y_t) = X_t\, dY_t + Y_t\, dX_t + dX_t\, dY_t$, con un término cruzado que no existe en el cálculo ordinario.
- **Versión multidimensional.** Con varios movimientos brownianos independientes, $dW^i\, dW^j = \delta_{ij}\, dt$.

:::figura[Propiedad del browniano geométrico: aplicado a f(t, x) = exp((μ - σ²/2)t + σx), el lema reconstruye la trayectoria del precio y el término de Itô compensa la corrección σ²/2.]{componente="ItoLemma"}
```yaml
modo: lema
funcion: geometrico
mu: 0.1
sigma: 0.8
nivelMaximo: 10
```
:::

## Errores comunes

- **Aplicar la regla de la cadena ordinaria.** $d(W_t^2) \ne 2 W_t\, dW_t$; falta el término $dt$.
- **Conservar términos de orden superior.** $(dt)^2$ y $dW_t\, dt$ son despreciables; solo $(dW_t)^2 = dt$ sobrevive.
- **Olvidar la difusión al cuadrado.** Para $dX = a\, dt + b\, dW$ el término es $\tfrac{1}{2} b^2 f_{xx}\, dt$, no $\tfrac{1}{2} f_{xx}\, dt$.

:::figura[Error común: aplicar la regla ordinaria a f(x) = eˣ. La suma de f'(W) dW se queda por debajo de e^W, y la diferencia sigue al término de Itô acumulado.]{componente="ItoLemma"}
```yaml
modo: lema
funcion: exponencial
nivelMaximo: 10
```
:::

## Conexiones

Generaliza las [[reglas-de-derivacion]] al cálculo estocástico usando la [[integral-de-ito]] y la [[variacion-cuadratica]]. Da la solución del [[movimiento-browniano-geometrico]], es la herramienta para resolver [[ecuaciones-diferenciales-estocasticas]] y lleva a la [[ecuacion-de-fokker-planck]].

## Formulario

:::formula[Lema de Itô]
$$
df(t, X_t) = \Big(f_t + a_t f_x + \tfrac{1}{2} b_t^2 f_{xx}\Big)\, dt + b_t f_x\, dW_t
$$

- $f_t$, $f_x$, $f_{xx}$: derivadas parciales de $f$.
- $a_t$: deriva y $b_t$: difusión del proceso $X$.
- $dW_t$: incremento browniano.
:::

:::formula[Caso del movimiento browniano]
$$
df(W_t) = f'(W_t)\, dW_t + \tfrac{1}{2} f''(W_t)\, dt
$$

- $f'$, $f''$: primera y segunda derivadas.
- $W_t$: movimiento browniano.
:::

:::formula[Tabla de multiplicación]
$$
(dW_t)^2 = dt, \qquad dW_t\, dt = 0, \qquad (dt)^2 = 0
$$

- $dW_t$: incremento browniano; $dt$: incremento del tiempo.
:::

:::formula[Logaritmo del browniano geométrico]
$$
d \log S_t = \big(\mu - \tfrac{\sigma^2}{2}\big)\, dt + \sigma\, dW_t
$$

- $S_t$: browniano geométrico con deriva $\mu$ y volatilidad $\sigma$.
:::
