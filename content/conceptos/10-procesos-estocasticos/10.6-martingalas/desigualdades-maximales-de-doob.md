---
id: desigualdades-maximales-de-doob
titulo: Desigualdades maximales de Doob
titulo_en: Doob's maximal inequalities
alias:
  - desigualdad maximal de Doob
  - desigualdad Lp de Doob
  - desigualdad de Kolmogorov
modulo: 10
submodulo: '10.6'
orden: 5
nivel: avanzado
prerrequisitos:
  - submartingalas-y-supermartingalas
  - desigualdad-de-markov
etiquetas:
  - martingalas
  - desigualdades
  - máximo de un proceso
  - cotas de probabilidad
resumen: >
  Acotan la probabilidad de que el máximo de una submartingala hasta el tiempo n supere un nivel,
  usando solo su valor en el tiempo n. Controlan toda la trayectoria al precio de un solo tiempo.
formula: 'P\Big(\max_{k \le n} X_k \ge \lambda\Big) \le \frac{\mathbb{E}[X_n^+]}{\lambda}, \qquad \mathbb{E}\Big[\max_{k \le n} M_k^2\Big] \le 4\,\mathbb{E}[M_n^2]'
visualizacion:
  componente: MartingaleLab
  parametros:
    modo: maximal
    desigualdad: maximal
    lambda: 15
    pasos: 100
    trayectorias: 300
    semilla: 3
referencias:
  - clave: durrett
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un inversionista sigue el valor de una cartera durante 100 días, modelado como un juego justo que sube o baja una unidad por día. La desigualdad de Markov acota la probabilidad de que el valor del último día supere 15 unidades. Pero al inversionista le preocupa algo más fuerte: que en algún día del periodo el valor haya superado 15, por ejemplo porque eso dispara una orden automática.

Parece que controlar los 100 días requiere 100 cotas, una por día, y sumarlas daría algo inútil. La desigualdad maximal de Doob dice que basta con una: la misma cota que Markov da para el último día vale para el máximo de todo el periodo. La razón es que una submartingala que alcanzó el nivel en algún momento tiende, en promedio, a seguir por encima de ese nivel hasta el final; en el tiempo $n$ se refleja lo que pasó antes.

La versión cuadrática dice algo parecido para la escala: el máximo de $M_k^2$ en todo el periodo es, en promedio, a lo más cuatro veces $M_n^2$. La trayectoria completa no puede ser mucho más grande que su valor final típico.

## Definición

:::teorema[Desigualdad maximal de Doob]
Sea $(X_n)$ una submartingala y $\lambda > 0$. Entonces
$$
P\Big(\max_{k \le n} X_k \ge \lambda\Big) \le \frac{\mathbb{E}[X_n^+]}{\lambda}.
$$
Si $(M_n)$ es una martingala, aplicándola a la submartingala $|M_n|^p$ con $p \ge 1$:
$$
P\Big(\max_{k \le n} |M_k| \ge \lambda\Big) \le \frac{\mathbb{E}[|M_n|^p]}{\lambda^p}.
$$
:::

:::teorema[Desigualdad Lp de Doob]
Si $(M_n)$ es una martingala y $p > 1$,
$$
\mathbb{E}\Big[\max_{k \le n} |M_k|^p\Big] \le \Big(\frac{p}{p - 1}\Big)^p\,\mathbb{E}[|M_n|^p].
$$
Con $p = 2$ la constante es 4.
:::

Con $p = 2$ y $M_n$ una suma de variables independientes con media cero, la primera desigualdad es la desigualdad de Kolmogorov: $P(\max_{k \le n} |M_k| \ge \lambda) \le \operatorname{Var}(M_n)/\lambda^2$.

:::nota[Qué significa cada símbolo]
- $X_n$: submartingala; $X_n^+ = \max(X_n, 0)$ es su parte positiva.
- $M_n$: martingala.
- $\max_{k \le n} X_k$: mayor valor del proceso entre los tiempos 0 y $n$.
- $\lambda$: nivel que se quiere acotar, positivo.
- $p$: exponente del momento; $p/(p - 1)$ es la constante de la desigualdad $L^p$.
- $\mathbb{E}[\cdot]$: esperanza.
:::

## Cómo usar la visualización

Se simulan caminatas simétricas que parten de 0. En el modo de la desigualdad maximal, las trayectorias que ya alcanzaron el nivel $\lambda$ cambian de color, y una gráfica lateral compara la fracción simulada con la probabilidad exacta, calculada con el principio de reflexión, y con la cota de Doob. En el modo cuadrático, se acumula el promedio de $\max_{k \le n} S_k^2$ entre $\mathbb{E}[S_n^2] = n$ y la cota $4n$.

Se controlan el nivel, el número de pasos y el número de trayectorias.

Experimentos sugeridos:

- Con $\lambda = 15$ y 100 pasos, verifica que la fracción que cruzó se acerca a 0.133 y la cota vale 0.265.
- Sube $\lambda$ a 25 y observa que la cota, 0.159, se vuelve muy holgada frente a la probabilidad exacta, 0.012.
- Cambia al modo cuadrático y observa que el promedio del máximo cuadrado queda entre $n$ y $4n$.

## Ejemplo

Sea $S_n$ una caminata simétrica con pasos $\pm 1$ y $S_0 = 0$, con $n = 100$ y $\lambda = 15$.

1. $S_n$ es martingala, así que $S_n^+$ es submartingala no negativa.
2. Parte positiva esperada: $\mathbb{E}[S_{100}^+] = 3.979$, que se calcula con la distribución binomial de $S_{100}$.
3. Cota de Doob: $P(\max_{k \le 100} S_k \ge 15) \le 3.979/15 = 0.265$.
4. Valor exacto, por el principio de reflexión: $P(\max_{k \le 100} S_k \ge 15) = P(S_{100} \ge 15) + P(S_{100} > 15) = 0.133$.
5. La cota de Kolmogorov para $\max |S_k|$ da $\operatorname{Var}(S_{100})/15^2 = 100/225 = 0.444$, más holgada porque controla los dos lados.

:::figura[El ejemplo con λ = 15 y 100 pasos: la fracción de caminatas que alcanzó 15 se acerca a la probabilidad exacta 0.133, por debajo de la cota de Doob 0.265.]{componente="MartingaleLab"}
```yaml
modo: maximal
desigualdad: maximal
lambda: 15
pasos: 100
trayectorias: 400
```
:::

## Propiedades

- **Mismo precio que Markov.** La cota para el máximo de todo el periodo es la que la desigualdad de Markov da para el último tiempo.
- **Versión cuadrática.** $\mathbb{E}[\max_{k \le n} M_k^2] \le 4\,\mathbb{E}[M_n^2]$; para la caminata, $4n$.
- **Herramienta de convergencia.** Con ellas se demuestra que una martingala acotada en $L^2$ converge casi seguramente, y la ley fuerte de los grandes números para sumas con varianza finita.
- **Cota que no depende de la forma de la trayectoria.** Solo usa el valor esperado en el tiempo final, así que vale para cualquier submartingala, aunque sus incrementos no sean independientes.

:::figura[Propiedad cuadrática: el promedio de max S_k² en 100 pasos queda entre E[S²ₙ] = 100 y la cota de Doob 400.]{componente="MartingaleLab"}
```yaml
modo: maximal
desigualdad: l2
pasos: 100
trayectorias: 400
```
:::

## Errores comunes

- **Esperar que la cota sea ajustada.** Es una cota universal: para la caminata con $\lambda = 25$ y 100 pasos da 0.159, mientras la probabilidad exacta es 0.012. Sirve para demostrar resultados, no para calcular probabilidades precisas.
- **Aplicarla a procesos que no son submartingalas.** Para una supermartingala que empieza alta y baja, el máximo ocurre al inicio y $\mathbb{E}[X_n^+]$ puede ser cero aunque el máximo supere $\lambda$.
- **Confundir el máximo con el valor final.** $P(S_{100} \ge 15) = 0.0666$, cerca de la mitad de $P(\max_{k \le 100} S_k \ge 15) = 0.133$: el máximo supera el nivel mucho más seguido que el valor final.

:::figura[Error común: la cota puede ser muy holgada. Con λ = 25, la cota de Doob vale 0.159 y casi ninguna caminata alcanza el nivel.]{componente="MartingaleLab"}
```yaml
modo: maximal
desigualdad: maximal
lambda: 25
pasos: 100
trayectorias: 400
```
:::

## Conexiones

Extiende la [[desigualdad-de-markov]] y la [[desigualdad-de-chebyshev]] del valor final al máximo de toda la trayectoria de una [[submartingalas-y-supermartingalas|submartingala]]. En la [[caminata-aleatoria-simple]] el valor exacto se obtiene con el [[principio-de-reflexion]]. Se usa para demostrar el [[teorema-de-convergencia-de-martingalas]] y la [[ley-fuerte-de-los-grandes-numeros]], y su demostración aplica el [[teorema-de-paro-opcional]] al primer tiempo en que se alcanza $\lambda$.

## Formulario

:::formula[Desigualdad maximal de Doob]
$$
P\Big(\max_{k \le n} X_k \ge \lambda\Big) \le \frac{\mathbb{E}[X_n^+]}{\lambda}
$$

- $X_k$: submartingala en el tiempo $k$.
- $X_n^+$: parte positiva del valor en el tiempo final $n$.
- $\lambda$: nivel, positivo.
- $\max_{k \le n}$: máximo entre los tiempos 0 y $n$.
:::

:::formula[Versión para momentos de una martingala]
$$
P\Big(\max_{k \le n} |M_k| \ge \lambda\Big) \le \frac{\mathbb{E}[|M_n|^p]}{\lambda^p}
$$

- $M_k$: martingala.
- $p \ge 1$: exponente del momento.
- $\lambda$: nivel, positivo.
- $n$: tiempo final.
:::

:::formula[Desigualdad Lp de Doob]
$$
\mathbb{E}\Big[\max_{k \le n} |M_k|^p\Big] \le \Big(\frac{p}{p - 1}\Big)^p\,\mathbb{E}[|M_n|^p]
$$

- $M_k$: martingala.
- $p > 1$: exponente; con $p = 2$ la constante es 4.
- $n$: tiempo final.
:::

:::formula[Desigualdad de Kolmogorov]
$$
P\Big(\max_{k \le n} |S_k| \ge \lambda\Big) \le \frac{\operatorname{Var}(S_n)}{\lambda^2}
$$

- $S_k$: suma de $k$ variables independientes con media cero.
- $\operatorname{Var}(S_n)$: varianza de la suma completa.
- $\lambda$: nivel, positivo.
:::
