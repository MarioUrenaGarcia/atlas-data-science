---
id: ley-de-little
titulo: Ley de Little
titulo_en: Little's law
alias:
  - fórmula de Little
  - L = λW
modulo: 10
submodulo: '10.5'
orden: 6
nivel: intermedio
prerrequisitos:
  - cola-mm1
etiquetas:
  - teoría de colas
  - promedios temporales
  - tiempo en el sistema
  - flujo
resumen: >
  En cualquier sistema estable, el número medio de clientes es la tasa de llegadas por el tiempo medio
  que cada uno permanece: L = λW, sin importar las leyes de llegadas y de servicio.
formula: 'L = \lambda W, \qquad L_q = \lambda W_q'
visualizacion:
  componente: QueueSimulator
  parametros:
    modo: little
    llegadas: M
    servicio: M
    servidores: 1
    lambda: 0.5
    mu: 0.7
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

En la sala de espera de una clínica entran en promedio 12 pacientes por hora y cada uno se queda en promedio 25 minutos, entre la espera y la consulta. ¿Cuántos pacientes hay en la clínica en un momento típico? Si cada hora entran 12 y cada uno ocupa un lugar durante 25 minutos, cada hora se acumulan $12 \times 25 = 300$ minutos de presencia, que repartidos en 60 minutos son 5 personas presentes en promedio.

Ese cálculo es la ley de Little: el número medio de clientes $L$ es la tasa de llegadas $\lambda$ por el tiempo medio en el sistema $W$. Su fuerza está en lo poco que pide. No importa cómo lleguen los clientes, cuánto tarde el servicio, cuántos servidores haya ni en qué orden se atienda: basta que el sistema sea estable, que no acumule clientes sin límite.

La razón es contable. Si se dibuja una barra por cliente, desde que llega hasta que se va, el área total de las barras se puede sumar de dos maneras: barra por barra, que da el número de clientes por su tiempo medio, o instante por instante, contando cuántas barras cruzan cada momento, que da el tiempo transcurrido por el número medio presente. Las dos sumas son la misma área.

## Definición

:::teorema[Ley de Little]
Considérese un sistema al que llegan clientes con tasa de largo plazo $\lambda = \lim_{t \to \infty} A(t)/t$ y en el que cada cliente permanece un tiempo $T_i$ con media de largo plazo $W = \lim_{n \to \infty} \frac{1}{n}\sum_{i=1}^{n} T_i$. Si ambos límites existen y son finitos, el número medio de clientes presentes $L = \lim_{t \to \infty} \frac{1}{t}\int_0^t N(s)\,ds$ existe y
$$
L = \lambda W.
$$
:::

Aplicada solo a la fila da $L_q = \lambda W_q$, y aplicada solo a los servidores da que el número medio de servidores ocupados es $\lambda\,\mathbb{E}[S]$.

:::nota[Qué significa cada símbolo]
- $L$: número medio de clientes en el sistema, promediado en el tiempo.
- $\lambda$: tasa de llegadas de los clientes que entran.
- $W$: tiempo medio que un cliente pasa en el sistema.
- $A(t)$: número de llegadas hasta el instante $t$.
- $T_i$: tiempo que el cliente $i$ pasa en el sistema.
- $N(s)$: número de clientes presentes en el instante $s$.
- $L_q$, $W_q$: número medio y tiempo medio en la fila.
- $\mathbb{E}[S]$: duración media del servicio.
:::

## Cómo usar la visualización

Cada cliente es una barra horizontal desde su llegada hasta su salida, con la espera y el servicio en colores distintos. La gráfica de abajo es $N(t)$, el número de barras que cruzan cada instante, con su área sombreada. El panel calcula $L$ como área entre tiempo, $\lambda$ como clientes entre tiempo y $W$ como promedio de los tiempos, y muestra que $\lambda W$ coincide con $L$.

Los controles cambian las leyes de llegadas y servicio, el número de servidores y las tasas.

Experimentos sugeridos:

- Verifica que $L$ y $\lambda W$ coinciden en todo momento cuando $W$ se calcula con todos los tiempos, incluidos los de los clientes que siguen dentro.
- Cambia las llegadas a deterministas y el servicio a hiperexponencial y observa que la igualdad se mantiene.
- Sube a dos servidores y observa que las barras se acortan y el área baja, sin romper la igualdad.

## Ejemplo

En la clínica entran $\lambda = 12$ pacientes por hora y cada uno permanece en promedio $W = 25$ minutos.

1. En las mismas unidades: $W = 25/60 = 0.417$ horas.
2. Número medio de pacientes presentes: $L = 12 \times 0.417 = 5$.
3. Si la espera en la sala es en promedio $W_q = 15$ minutos, el número medio de pacientes esperando es $L_q = 12 \times 0.25 = 3$.
4. El número medio en consulta es la diferencia: $5 - 3 = 2$, igual a $\lambda\,\mathbb{E}[S] = 12 \times 10/60$, con consultas de 10 minutos.
5. Si la clínica quiere a lo más 4 pacientes presentes en promedio con la misma demanda, necesita bajar el tiempo medio a $4/12$ horas, 20 minutos.

:::figura[El ejemplo de las barras: con λ = 0.5 y μ = 0.7 en un consultorio M/M/1, el área bajo N(t) entre el tiempo da L, que coincide exactamente con λW (cerca de 2.8 en esta corrida de 400 clientes, frente al valor de largo plazo 2.5).]{componente="QueueSimulator"}
```yaml
modo: little
llegadas: M
servicio: M
servidores: 1
lambda: 0.5
mu: 0.7
clientes: 400
```
:::

## Propiedades

- **Generalidad.** Vale para cualquier ley de llegadas y de servicio, cualquier número de servidores y cualquier disciplina, siempre que el sistema sea estable.
- **Se aplica a cualquier subsistema.** A la fila, a los servidores, a una estación de una red o a la red completa.
- **Identidad en una ventana finita.** Si el sistema empieza y termina vacío, el área bajo $N(t)$ es exactamente la suma de los tiempos de los clientes, de modo que la igualdad es exacta en la muestra.
- **Tres cantidades, dos mediciones.** Basta medir dos de $L$, $\lambda$ y $W$ para conocer la tercera.

:::figura[Propiedad de generalidad: en una oficina G/G/2 con llegadas deterministas y servicio hiperexponencial (λ = 1, μ = 0.7), el área bajo N(t) sigue coincidiendo con λW.]{componente="QueueSimulator"}
```yaml
modo: little
llegadas: D
servicio: H
servidores: 2
lambda: 1
mu: 0.7
clientes: 400
```
:::

## Errores comunes

- **Usar la tasa de los que llegan cuando hay rechazos.** En un sistema con capacidad, $\lambda$ es la tasa de los que entran: en M/M/1/3 con $\lambda = 1$ y $\mu = 1$, entra 75 % de los clientes y $L = 0.75 \times 2 = 1.5$.
- **Mezclar unidades.** $\lambda$ y $W$ deben usar la misma unidad de tiempo.
- **Aplicarla a un sistema que crece.** Si $\rho \ge 1$ el número de clientes no tiene promedio de largo plazo y la ley no se aplica.

:::figura[Error común: la tasa de entrada. En un taller M/M/1/3 con λ = 1 y μ = 1, una cuarta parte de los autos se rechaza; L = 1.5 se obtiene con la tasa de los que entran, 0.75, por W = 2.]{componente="QueueSimulator"}
```yaml
modo: kendall
llegadas: M
servicio: M
servidores: 1
capacidad: '3'
lambda: 1
mu: 1
```
:::

## Conexiones

Relaciona las medidas de la [[cola-mm1]], la [[cola-mmc]] y la [[cola-mg1-y-formula-de-pollaczek-khinchine|M/G/1]], y en la [[cola-mm-infinito]] da $L = \lambda/\mu$ de inmediato. Su demostración es un caso del [[teorema-ergodico-para-cadenas-de-markov|teorema ergódico]] y de los argumentos de [[procesos-de-renovacion|renovación con recompensa]]. Requiere la [[utilizacion-y-estabilidad-del-sistema|estabilidad del sistema]] y se aplica estación por estación en las [[redes-de-colas-de-jackson]].

## Formulario

:::formula[Ley de Little]
$$
L = \lambda W, \qquad L_q = \lambda W_q
$$

- $L$, $L_q$: número medio de clientes en el sistema y en la fila.
- $\lambda$: tasa de llegadas de los que entran.
- $W$, $W_q$: tiempo medio en el sistema y en la fila.
:::

:::formula[Definiciones como límites]
$$
\lambda = \lim_{t \to \infty}\frac{A(t)}{t}, \quad W = \lim_{n \to \infty}\frac{1}{n}\sum_{i=1}^{n} T_i, \quad L = \lim_{t \to \infty}\frac{1}{t}\int_0^t N(s)\,ds
$$

- $A(t)$: llegadas hasta $t$.
- $T_i$: tiempo del cliente $i$ en el sistema; $n$: número de clientes.
- $N(s)$: clientes presentes en el instante $s$.
:::

:::formula[Servidores ocupados]
$$
\text{servidores ocupados en promedio} = \lambda\,\mathbb{E}[S]
$$

- $\lambda$: tasa de llegadas.
- $\mathbb{E}[S]$: duración media del servicio.
:::
