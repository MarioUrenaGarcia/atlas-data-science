---
id: submartingalas-y-supermartingalas
titulo: Submartingalas y supermartingalas
titulo_en: Submartingales and supermartingales
alias:
  - submartingala
  - supermartingala
  - descomposición de Doob
  - juego favorable
  - juego desfavorable
modulo: 10
submodulo: '10.6'
orden: 2
nivel: avanzado
prerrequisitos:
  - martingala
  - caminata-simetrica-y-asimetrica
etiquetas:
  - martingalas
  - juego favorable
  - descomposición de Doob
  - procesos estocásticos
resumen: >
  Procesos cuyo pronóstico del siguiente valor es al menos (submartingala) o a lo más (supermartingala)
  el valor actual. Modelan juegos favorables y desfavorables.
formula: '\mathbb{E}[X_{n+1} \mid \mathcal{F}_n] \ge X_n \ \text{(sub)}, \qquad \mathbb{E}[X_{n+1} \mid \mathcal{F}_n] \le X_n \ \text{(super)}'
visualizacion:
  componente: MartingaleLab
  parametros:
    modo: sub-super
    p: 0.55
    trayectorias: 150
    pasos: 100
referencias:
  - clave: durrett
  - clave: karlin-taylor
publicado: true
---

## Intuición

En la ruleta americana, una apuesta de un peso al rojo gana con probabilidad $18/38$ y pierde con probabilidad $20/38$. Antes de cada giro, el mejor pronóstico del capital después del giro es el capital actual menos unos cinco centavos. El capital es una supermartingala: en promedio baja. Para el casino, que recibe lo que el jugador pierde, el capital es una submartingala: en promedio sube.

Los nombres parecen invertidos, pero vienen de la teoría del potencial: una función subarmónica está por debajo de su promedio en el futuro, igual que una submartingala está por debajo de su pronóstico. Una forma de recordarlo es que en una submartingala el valor presente es menor o igual que lo que se espera después.

Lo importante es que ambas se descomponen en dos piezas: una tendencia que se conoce de antemano y una martingala que lleva toda la parte impredecible. Si en cada giro se suman los cinco centavos que se esperan perder, lo que queda es un juego justo.

## Definición

:::definicion[Submartingala y supermartingala]
Sea $(X_n)$ adaptado a la filtración $(\mathcal{F}_n)$ con $\mathbb{E}[|X_n|] < \infty$ para todo $n$. El proceso es

- una **submartingala** si $\mathbb{E}[X_{n+1} \mid \mathcal{F}_n] \ge X_n$ para todo $n$;
- una **supermartingala** si $\mathbb{E}[X_{n+1} \mid \mathcal{F}_n] \le X_n$ para todo $n$.

Una martingala es a la vez submartingala y supermartingala.
:::

:::teorema[Descomposición de Doob]
Toda submartingala se escribe de manera única como $X_n = M_n + A_n$, donde $M_n$ es una martingala y $A_n$ es un proceso predecible y creciente con $A_0 = 0$:
$$
A_n = \sum_{k=1}^{n} \big(\mathbb{E}[X_k \mid \mathcal{F}_{k-1}] - X_{k-1}\big).
$$
:::

:::nota[Qué significa cada símbolo]
- $X_n$: valor del proceso en el tiempo $n$.
- $\mathcal{F}_n$: información disponible en el tiempo $n$.
- $\mathbb{E}[X_{n+1} \mid \mathcal{F}_n]$: pronóstico del siguiente valor con la información actual.
- $M_n$: parte martingala, que no tiene tendencia.
- $A_n$: compensador o tendencia predecible; predecible significa que $A_n$ se conoce con $\mathcal{F}_{n-1}$.
- $k$: índice de cada paso en la suma.
:::

## Cómo usar la visualización

El panel superior muestra el capital de muchos jugadores que ganan un peso con probabilidad $p$ y pierden un peso con probabilidad $1 - p$, con el promedio del conjunto y la tendencia predecible $A_n = n(2p - 1)$ en línea discontinua. El panel inferior resta esa tendencia a cada trayectoria: lo que queda es la parte martingala de la descomposición de Doob, cuyo promedio se mantiene en 0. El panel de valores indica si el proceso es submartingala, supermartingala o martingala.

El control de $p$ cambia el juego; también se ajustan el número de jugadores y de rondas.

Experimentos sugeridos:

- Con $p = 0.55$, verifica que el promedio sigue a la tendencia $0.1\,n$ y llega cerca de 10 en la ronda 100.
- Baja $p$ a 0.47, la ruleta, y observa que la tendencia apunta hacia abajo.
- Pon $p = 0.5$ y observa que la tendencia desaparece y los dos paneles coinciden.

## Ejemplo

Un jugador apuesta un peso al rojo en cada giro de la ruleta americana, con $p = 18/38 = 0.4737$. Sea $X_n$ su ganancia después de $n$ giros, con $X_0 = 0$.

1. Incremento esperado: $\mathbb{E}[X_{n+1} - X_n \mid \mathcal{F}_n] = p - (1 - p) = 2p - 1 = -2/38 = -0.0526$.
2. Como es negativo, $\mathbb{E}[X_{n+1} \mid \mathcal{F}_n] = X_n - 0.0526 \le X_n$: es supermartingala.
3. Tendencia: $A_n = -0.0526\,n$; después de 100 giros, $A_{100} = -5.26$ pesos.
4. Parte martingala: $M_n = X_n + 0.0526\,n$, un juego justo con incrementos $\pm 1$ desplazados.
5. Dispersión: $\operatorname{Var}(X_{100}) = 100\,(1 - 0.0526^2) = 99.7$, desviación 10.0 pesos, así que después de 100 giros muchos jugadores todavía van ganando aunque el promedio pierda 5.26.

:::figura[El ejemplo de la ruleta: con p = 0.4737 la tendencia baja 0.0526 por giro y llega a -5.26 en el giro 100; al restarla, el promedio del panel inferior queda en 0.]{componente="MartingaleLab"}
```yaml
modo: sub-super
p: 0.4737
trayectorias: 200
pasos: 100
```
:::

## Propiedades

- **Esperanza monótona.** En una submartingala $\mathbb{E}[X_n]$ es creciente; en una supermartingala, decreciente.
- **Funciones convexas de martingalas.** Si $M_n$ es martingala, $|M_n|$, $M_n^2$ y $\max(M_n, 0)$ son submartingalas, por la desigualdad de Jensen condicional.
- **Funciones cóncavas de martingalas.** $\log M_n$, cuando $M_n > 0$, es supermartingala.
- **Descomposición de Doob.** La tendencia $A_n$ es única y predecible, y lo que queda es una martingala.
- **Martingala como caso límite.** Con $p = 1/2$ la tendencia es cero y el proceso es martingala.

:::figura[Propiedad de descomposición de Doob: con p = 0.55, el promedio de los capitales sigue la tendencia 0.1 n, y al restarla las trayectorias del panel inferior se reparten alrededor de 0.]{componente="MartingaleLab"}
```yaml
modo: sub-super
p: 0.55
trayectorias: 200
pasos: 100
```
:::

:::figura[Propiedad de martingala como caso límite: con p = 0.5 la tendencia es nula y los dos paneles muestran el mismo juego justo.]{componente="MartingaleLab"}
```yaml
modo: sub-super
p: 0.5
trayectorias: 200
pasos: 100
```
:::

## Errores comunes

- **Pensar que cada trayectoria de una submartingala sube.** La desigualdad es sobre la esperanza condicional. Con $p = 0.52$ la tendencia en 100 rondas es solo $+4$, contra una desviación estándar cercana a 10, y una fracción grande de las trayectorias termina por debajo de 0.
- **Invertir los nombres.** "Super" no significa favorable: una supermartingala es un juego desfavorable para quien tiene el capital.
- **Olvidar la integrabilidad.** Sin $\mathbb{E}[|X_n|] < \infty$ la esperanza condicional puede no existir y la definición no aplica.

:::figura[Error común: una submartingala no sube en cada trayectoria. Con p = 0.52 la tendencia apenas llega a 4 en la ronda 100 y muchas trayectorias van por debajo de 0.]{componente="MartingaleLab"}
```yaml
modo: sub-super
p: 0.52
trayectorias: 200
pasos: 100
```
:::

## Conexiones

Generalizan la [[martingala]] y describen la [[caminata-simetrica-y-asimetrica|caminata asimétrica]] cuando $p \ne 1/2$. La [[desigualdad-de-jensen]] condicional produce submartingalas a partir de martingalas, y las [[desigualdades-maximales-de-doob]] se enuncian para submartingalas no negativas. El [[teorema-de-convergencia-de-martingalas]] vale para supermartingalas acotadas inferiormente, y la [[ruina-del-jugador-como-proceso|ruina del jugador]] con $p \ne 1/2$ se resuelve con la martingala $\big((1 - p)/p\big)^{X_n}$.

## Formulario

:::formula[Submartingala]
$$
\mathbb{E}[X_{n+1} \mid \mathcal{F}_n] \ge X_n
$$

- $X_n$: valor del proceso en el tiempo $n$.
- $\mathcal{F}_n$: información disponible en el tiempo $n$.
- $\mathbb{E}[X_{n+1} \mid \mathcal{F}_n]$: pronóstico del siguiente valor.
:::

:::formula[Supermartingala]
$$
\mathbb{E}[X_{n+1} \mid \mathcal{F}_n] \le X_n
$$

- $X_n$: valor del proceso en el tiempo $n$.
- $\mathcal{F}_n$: información disponible en el tiempo $n$.
- $\mathbb{E}[X_{n+1} \mid \mathcal{F}_n]$: pronóstico del siguiente valor.
:::

:::formula[Descomposición de Doob]
$$
X_n = M_n + A_n, \qquad A_n = \sum_{k=1}^{n} \big(\mathbb{E}[X_k \mid \mathcal{F}_{k-1}] - X_{k-1}\big)
$$

- $X_n$: submartingala que se descompone.
- $M_n$: parte martingala.
- $A_n$: tendencia predecible y creciente, con $A_0 = 0$.
- $\mathcal{F}_{k-1}$: información antes del paso $k$.
- $k$: índice de cada paso.
:::

:::formula[Tendencia de la caminata con probabilidad p]
$$
A_n = n(2p - 1)
$$

- $A_n$: tendencia acumulada después de $n$ pasos.
- $n$: número de pasos.
- $p$: probabilidad de subir un peso en cada paso; $2p - 1$ es el incremento esperado.
:::
